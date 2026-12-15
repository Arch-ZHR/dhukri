import { supabase } from './supabase';

export type Lang = 'ar' | 'en';
export type Reply = 'pending' | 'found' | 'none' | 'more';
export type DbBankStatus = 'not_sent' | 'waiting' | 'found' | 'nothing' | 'more_info';
export type AccountStatus = 'active' | 'dormant' | 'closed';
export type OpenedBy = 'father' | 'mother' | 'grandfather' | 'grandmother' | 'relative' | 'myself' | 'unsure';
export type SharesHint = 'yes' | 'unsure' | 'no';

export type Profile = {
  name: string;
  email: string;
  openedBy: OpenedBy | '';
  sharesHint: SharesHint | '';
  yearFrom: string;
  yearTo: string;
  letterLanguage: Lang;
};

export type FoundAccount = {
  id: string;
  bankRequestId: string;
  accountType: string;
  openedBy: OpenedBy | '';
  yearOpened: string;
  accountStatus: AccountStatus;
  balance: string;
  createdAt: string;
};

export type DbRequestRow = {
  user_id: string;
  full_name: string;
  contact_email: string | null;
  letter_language: Lang;
  opened_by: OpenedBy | null;
  shares_hint: SharesHint | null;
  year_from: number | null;
  year_to: number | null;
  created_at: string;
  updated_at: string;
};

export type DbBankRequestRow = {
  id: string;
  user_id: string;
  bank_key: string;
  bank_name_ar: string;
  bank_name_en: string;
  is_custom: boolean;
  status: DbBankStatus;
  sent_at: string | null;
  updated_at: string;
};

export type DbFoundAccountRow = {
  id: string;
  user_id: string;
  bank_request_id: string;
  account_type: string | null;
  opened_by: OpenedBy | null;
  year_opened: number | null;
  account_status: AccountStatus;
  balance: string | number | null;
  created_at: string;
};

export function toDbStatus(sent: boolean, reply: Reply): DbBankStatus {
  if (!sent) return 'not_sent';
  if (reply === 'found') return 'found';
  if (reply === 'none') return 'nothing';
  if (reply === 'more') return 'more_info';
  return 'waiting';
}

export function fromDbStatus(status: DbBankStatus): { sent: boolean; reply: Reply } {
  switch (status) {
    case 'not_sent':
      return { sent: false, reply: 'pending' };
    case 'waiting':
      return { sent: true, reply: 'pending' };
    case 'found':
      return { sent: true, reply: 'found' };
    case 'nothing':
      return { sent: true, reply: 'none' };
    case 'more_info':
      return { sent: true, reply: 'more' };
  }
}

export function mapFoundAccountRow(row: DbFoundAccountRow): FoundAccount {
  return {
    id: row.id,
    bankRequestId: row.bank_request_id,
    accountType: row.account_type ?? '',
    openedBy: row.opened_by ?? '',
    yearOpened: row.year_opened != null ? String(row.year_opened) : '',
    accountStatus: row.account_status,
    balance: row.balance != null ? String(row.balance) : '',
    createdAt: row.created_at,
  };
}

export async function loadUserData(userId: string) {
  if (!supabase) throw new Error('Supabase is not configured');

  const [requestRes, bankRes, foundRes] = await Promise.all([
    supabase.from('requests').select('*').eq('user_id', userId).maybeSingle(),
    supabase.from('bank_requests').select('*').eq('user_id', userId).order('updated_at', { ascending: true }),
    supabase.from('found_accounts').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
  ]);

  if (requestRes.error) throw requestRes.error;
  if (bankRes.error) throw bankRes.error;
  if (foundRes.error) throw foundRes.error;

  return {
    request: (requestRes.data as DbRequestRow | null) ?? null,
    bankRequests: (bankRes.data as DbBankRequestRow[] | null) ?? [],
    foundAccounts: ((foundRes.data as DbFoundAccountRow[] | null) ?? []).map(mapFoundAccountRow),
  };
}

export async function saveRequestProfile(userId: string, profile: Profile) {
  if (!supabase) throw new Error('Supabase is not configured');

  const payload = {
    user_id: userId,
    full_name: profile.name,
    contact_email: profile.email || null,
    letter_language: profile.letterLanguage,
    opened_by: profile.openedBy || null,
    shares_hint: profile.sharesHint || null,
    year_from: profile.yearFrom ? Number(profile.yearFrom) : null,
    year_to: profile.yearTo ? Number(profile.yearTo) : null,
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase.from('requests').upsert(payload, { onConflict: 'user_id' });
  if (error) throw error;
}

export async function upsertBankRequests(
  userId: string,
  selected: Array<{ id: string; ar: string; en: string }>,
): Promise<DbBankRequestRow[]> {
  if (!supabase) throw new Error('Supabase is not configured');
  if (selected.length === 0) return [];

  const now = new Date().toISOString();
  const rows = selected.map((bank) => ({
    user_id: userId,
    bank_key: bank.id,
    bank_name_ar: bank.ar,
    bank_name_en: bank.en,
    is_custom: false,
    status: 'not_sent' as DbBankStatus,
    sent_at: null,
    updated_at: now,
  }));

  const { data, error } = await supabase
    .from('bank_requests')
    .upsert(rows, { onConflict: 'user_id,bank_key', ignoreDuplicates: true })
    .select('*');

  if (error) throw error;
  return (data as DbBankRequestRow[] | null) ?? [];
}

export async function updateBankRequestStatus(
  userId: string,
  bankRequestId: string,
  status: DbBankStatus,
  sentAt?: string | null,
) {
  if (!supabase) throw new Error('Supabase is not configured');

  const patch: { status: DbBankStatus; updated_at: string; sent_at?: string | null } = {
    status,
    updated_at: new Date().toISOString(),
  };
  if (sentAt !== undefined) {
    patch.sent_at = sentAt;
  }

  const { error } = await supabase
    .from('bank_requests')
    .update(patch)
    .eq('id', bankRequestId)
    .eq('user_id', userId);

  if (error) throw error;
}

export async function insertFoundAccount(
  userId: string,
  input: {
    bankRequestId: string;
    accountType: string;
    openedBy: OpenedBy | '';
    yearOpened: string;
    accountStatus: AccountStatus;
    balance: string;
  },
): Promise<FoundAccount> {
  if (!supabase) throw new Error('Supabase is not configured');

  const parsedBalance = input.balance.trim() === '' ? null : Number(input.balance.trim());
  const { data, error } = await supabase
    .from('found_accounts')
    .insert({
      user_id: userId,
      bank_request_id: input.bankRequestId,
      account_type: input.accountType.trim() || null,
      opened_by: input.openedBy || null,
      year_opened: input.yearOpened ? Number(input.yearOpened) : null,
      account_status: input.accountStatus,
      balance: parsedBalance !== null && !Number.isNaN(parsedBalance) ? parsedBalance : null,
    })
    .select('*')
    .single();

  if (error) throw error;
  return mapFoundAccountRow(data as DbFoundAccountRow);
}

export async function deleteFoundAccount(userId: string, foundAccountId: string) {
  if (!supabase) throw new Error('Supabase is not configured');

  const { error } = await supabase
    .from('found_accounts')
    .delete()
    .eq('id', foundAccountId)
    .eq('user_id', userId);

  if (error) throw error;
}

export async function deleteAllUserData(userId: string) {
  if (!supabase) throw new Error('Supabase is not configured');

  const foundDel = await supabase.from('found_accounts').delete().eq('user_id', userId);
  if (foundDel.error) throw foundDel.error;

  const banksDel = await supabase.from('bank_requests').delete().eq('user_id', userId);
  if (banksDel.error) throw banksDel.error;

  const reqDel = await supabase.from('requests').delete().eq('user_id', userId);
  if (reqDel.error) throw reqDel.error;
}

export function mapAuthError(error: { message?: string } | null, lang: Lang): string {
  const msg = (error?.message || '').toLowerCase();
  if (msg.includes('invalid login credentials')) {
    return lang === 'ar'
      ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
      : 'Incorrect email or password.';
  }
  if (msg.includes('email not confirmed')) {
    return lang === 'ar'
      ? 'يرجى تأكيد بريدك الإلكتروني أولاً من الرسالة التي وصلتك.'
      : 'Please confirm your email address first using the link we sent you.';
  }
  if (msg.includes('user already registered') || msg.includes('already been registered')) {
    return lang === 'ar'
      ? 'هذا البريد الإلكتروني مسجل مسبقاً. جرّب تسجيل الدخول.'
      : 'This email is already registered. Try logging in instead.';
  }
  if (msg.includes('password should be at least') || msg.includes('weak password')) {
    return lang === 'ar'
      ? 'يجب أن تكون كلمة المرور 6 أحرف على الأقل.'
      : 'Password must be at least 6 characters.';
  }
  if (msg.includes('invalid email') || msg.includes('unable to validate email')) {
    return lang === 'ar'
      ? 'يرجى إدخال بريد إلكتروني صحيح.'
      : 'Please enter a valid email address.';
  }
  if (msg.includes('rate limit') || msg.includes('too many requests')) {
    return lang === 'ar'
      ? 'تم إرسال عدة محاولات بسرعة. انتظر قليلاً ثم حاول مرة أخرى.'
      : 'Too many attempts. Please wait a moment and try again.';
  }
  return lang === 'ar'
    ? 'تعذر إتمام الطلب الآن. يرجى المحاولة مرة أخرى.'
    : 'Something went wrong. Please try again.';
}
