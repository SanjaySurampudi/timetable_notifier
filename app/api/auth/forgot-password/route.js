// app/api/auth/forgot-password/route.js
import { NextResponse } from 'next/server';
import { supabase, getSupabaseAdmin } from '@/lib/supabase';

const VALID_ROLES = ['user', 'pre_admin', 'admin'];

function getSiteOrigin(request) {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configuredUrl) {
    return configuredUrl.replace(/\/+$/, '');
  }

  const originHeader = request.headers.get('origin');
  if (originHeader && originHeader !== 'null') {
    return originHeader.replace(/\/+$/, '');
  }

  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  if (forwardedHost) {
    const forwardedProto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() || 'https';
    return `${forwardedProto}://${forwardedHost}`;
  }

  const host = request.headers.get('host');
  if (host && !host.startsWith('localhost') && !host.startsWith('127.0.0.1')) {
    return `https://${host}`;
  }

  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }

  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }

  return new URL(request.url).origin;
}

async function findAccountByIdentifier(supabaseAdmin, table, identifier) {
  const { data: byRoll } = await supabaseAdmin
    .from(table)
    .select('id, email, roll_number')
    .eq('roll_number', identifier)
    .limit(1);

  if (byRoll && byRoll.length > 0) {
    return byRoll[0];
  }

  const { data: byEmail } = await supabaseAdmin
    .from(table)
    .select('id, email, roll_number')
    .eq('email', identifier)
    .limit(1);

  if (byEmail && byEmail.length > 0) {
    return byEmail[0];
  }

  return null;
}

export async function POST(request) {
  try {
    const body = await request.json();
    const role = VALID_ROLES.includes(body.role) ? body.role : 'user';
    const identifier = (body.identifier || '').trim();

    if (!identifier) {
      return NextResponse.json(
        {
          error:
            role === 'admin'
              ? 'Admin email address is required'
              : 'Roll number or college email is required',
        },
        { status: 400 }
      );
    }

    // 1. Admin Role -> Supabase Auth Password Recovery Email
    if (role === 'admin') {
      if (!identifier.includes('@')) {
        return NextResponse.json(
          { error: 'Please enter a valid admin email address' },
          { status: 400 }
        );
      }

      const origin = getSiteOrigin(request);

      const { error } = await supabase.auth.resetPasswordForEmail(identifier, {
        redirectTo: `${origin}/reset-password`,
      });

      if (error) {
        console.error('[Forgot Password][Admin] Supabase error:', error.message);
        if (error.status === 429) {
          return NextResponse.json(
            { error: 'Too many reset requests. Please wait a moment and try again.' },
            { status: 429 }
          );
        }
      }

      return NextResponse.json(
        {
          success: true,
          role: 'admin',
          message:
            'If an admin account is registered with that email, a password reset link has been sent to your inbox.',
        },
        { status: 200 }
      );
    }

    // 2. Pre-Admin or Standard User -> Verify account & log reset request for Admin
    const supabaseAdmin = getSupabaseAdmin();
    const table = role === 'pre_admin' ? 'pre_admins' : 'users';
    const roleLabel = role === 'pre_admin' ? 'Pre-Admin' : 'User';

    const account = await findAccountByIdentifier(supabaseAdmin, table, identifier);

    if (account) {
      const displayName = account.roll_number || account.email || identifier;
      const contactEmail =
        account.email ||
        (identifier.includes('@') ? identifier : 'not-provided@college.edu');

      const { error: reqErr } = await supabaseAdmin.from('requests').insert([
        {
          name: displayName,
          email: contactEmail,
          classroom: `Password Reset (${roleLabel})`,
          message: `Password reset requested via Login Portal for ${roleLabel} account (${identifier}).`,
          status: 'pending',
        },
      ]);

      if (reqErr) {
        console.error(`[Forgot Password][${roleLabel}] Failed to create request:`, reqErr);
      }
    }

    console.log(
      `[Forgot Password] Role: ${role}, Identifier: "${identifier}", Found: ${Boolean(account)}`
    );

    return NextResponse.json(
      {
        success: true,
        role,
        message: `If a ${roleLabel} account matches "${identifier}", a password reset request has been submitted to the administrator.`,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[Forgot Password Error]:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
