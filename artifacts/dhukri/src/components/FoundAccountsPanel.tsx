import { useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { AccountStatus, FoundAccount, OpenedBy } from '@/lib/dhukriData';
import { NumberedText } from '@/components/NumberedText';

type FoundAccountsCopy = {
  foundAccountsHeading: string;
  addFoundAccount: string;
  accountTypeLabel: string;
  accountTypePlaceholder: string;
  openedByLabel: string;
  openedByPlaceholder: string;
  openedByOptions: Record<OpenedBy, string>;
  yearOpenedLabel: string;
  yearSelectPlaceholder: string;
  accountStatusLabel: string;
  accountStatusPlaceholder: string;
  accountStatusOptions: Record<AccountStatus, string>;
  balanceLabel: string;
  balancePlaceholder: string;
  saveAccount: string;
  saving: string;
  deleteDataCancel: string;
  removeAccount: string;
  currencyKd: string;
};

type FoundAccountsPanelProps = {
  bankRequestId: string;
  accounts: FoundAccount[];
  yearOptions: string[];
  copy: FoundAccountsCopy;
  compact?: boolean;
  emptyPrompt?: string;
  addButtonLabel?: string;
  onAdd: (input: {
    bankRequestId: string;
    accountType: string;
    openedBy: OpenedBy | '';
    yearOpened: string;
    accountStatus: AccountStatus;
    balance: string;
  }) => Promise<boolean>;
  onDelete: (id: string) => Promise<void>;
};

export function FoundAccountsPanel({
  bankRequestId,
  accounts,
  yearOptions,
  copy,
  compact = false,
  emptyPrompt,
  addButtonLabel,
  onAdd,
  onDelete,
}: FoundAccountsPanelProps) {
  const [openForm, setOpenForm] = useState(false);
  const [accountType, setAccountType] = useState('');
  const [openedBy, setOpenedBy] = useState<OpenedBy | ''>('');
  const [yearOpened, setYearOpened] = useState('');
  const [accountStatus, setAccountStatus] = useState<AccountStatus | ''>(compact ? '' : 'dormant');
  const [balance, setBalance] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!accountStatus) return;
    setSaving(true);
    try {
      const ok = await onAdd({
        bankRequestId,
        accountType,
        openedBy,
        yearOpened,
        accountStatus,
        balance,
      });
      if (ok) {
        setAccountType('');
        setOpenedBy('');
        setYearOpened('');
        setAccountStatus(compact ? '' : 'dormant');
        setBalance('');
        setOpenForm(false);
      }
    } finally {
      setSaving(false);
    }
  };

  const yearField = (
    <div className="field">
      <label htmlFor={`acc-year-${bankRequestId}`}>{copy.yearOpenedLabel}</label>
      <select
        id={`acc-year-${bankRequestId}`}
        value={yearOpened}
        onChange={(e) => setYearOpened(e.target.value)}
        dir="ltr"
      >
        <option value="">{copy.yearSelectPlaceholder}</option>
        {yearOptions.map((year) => (
          <option value={year} key={year}>
            {year}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <div className={`found-accounts-box ${compact ? 'compact' : ''}`} data-testid={`panel-found-accounts-${bankRequestId}`}>
      {compact ? (
        !openForm && (
          <div className="found-accounts-empty-prompt">
            <p>{emptyPrompt}</p>
            <button
              type="button"
              className="button secondary small"
              onClick={() => setOpenForm(true)}
              data-testid={`button-add-found-account-${bankRequestId}`}
            >
              <Plus size={14} />
              {addButtonLabel ?? copy.addFoundAccount}
            </button>
          </div>
        )
      ) : (
        <div className="found-accounts-header">
          <span className="reply-label" style={{ margin: 0 }}>{copy.foundAccountsHeading}</span>
          {!openForm && (
            <button
              type="button"
              className="button secondary small"
              onClick={() => setOpenForm(true)}
              data-testid={`button-add-found-account-${bankRequestId}`}
            >
              <Plus size={14} />
              {copy.addFoundAccount}
            </button>
          )}
        </div>
      )}

      {accounts.length > 0 && (
        <div className="found-accounts-list">
          {accounts.map((acc) => (
            <div className="found-account-row" key={acc.id} data-testid={`row-saved-account-${acc.id}`}>
              <div className="found-account-meta">
                <strong>
                  {acc.accountType ? <NumberedText text={acc.accountType} /> : copy.accountStatusOptions[acc.accountStatus]}
                  {acc.balance !== '' && (
                    <>
                      {' · '}
                      <span dir="ltr">{Number(acc.balance).toFixed(3)} {copy.currencyKd}</span>
                    </>
                  )}
                </strong>
                <span>
                  {copy.accountStatusOptions[acc.accountStatus]}
                  {acc.yearOpened && <> · <span dir="ltr">{acc.yearOpened}</span></>}
                  {acc.openedBy ? ` · ${copy.openedByOptions[acc.openedBy]}` : ''}
                </span>
              </div>
              <button
                type="button"
                className="button outline small"
                onClick={() => void onDelete(acc.id)}
                aria-label={copy.removeAccount}
                data-testid={`button-remove-account-${acc.id}`}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {openForm && (
        <form className={`found-account-form ${compact ? 'compact' : ''}`} onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="field">
              <label htmlFor={`acc-type-${bankRequestId}`}>{copy.accountTypeLabel}</label>
              <input
                id={`acc-type-${bankRequestId}`}
                value={accountType}
                onChange={(e) => setAccountType(e.target.value)}
                placeholder={copy.accountTypePlaceholder}
                data-testid={`input-account-type-${bankRequestId}`}
              />
            </div>
            {compact && yearField}
            <div className="field">
              <label htmlFor={`acc-status-${bankRequestId}`}>{copy.accountStatusLabel}</label>
              <select
                id={`acc-status-${bankRequestId}`}
                value={accountStatus}
                required={compact}
                onChange={(e) => setAccountStatus(e.target.value as AccountStatus | '')}
                data-testid={`select-account-status-${bankRequestId}`}
              >
                {compact && <option value="">{copy.accountStatusPlaceholder}</option>}
                <option value="active">{copy.accountStatusOptions.active}</option>
                <option value="dormant">{copy.accountStatusOptions.dormant}</option>
                <option value="closed">{copy.accountStatusOptions.closed}</option>
              </select>
            </div>
            {!compact && (
              <div className="field">
                <label htmlFor={`acc-opened-by-${bankRequestId}`}>{copy.openedByLabel}</label>
                <select
                  id={`acc-opened-by-${bankRequestId}`}
                  value={openedBy}
                  onChange={(e) => setOpenedBy(e.target.value as OpenedBy | '')}
                >
                  <option value="">{copy.openedByPlaceholder}</option>
                  {(['father', 'mother', 'grandfather', 'grandmother', 'relative', 'myself', 'unsure'] as OpenedBy[]).map(
                    (option) => (
                      <option value={option} key={option}>
                        {copy.openedByOptions[option]}
                      </option>
                    ),
                  )}
                </select>
              </div>
            )}
            {!compact && yearField}
            <div className="field full">
              <label htmlFor={`acc-balance-${bankRequestId}`}>{copy.balanceLabel}</label>
              <input
                id={`acc-balance-${bankRequestId}`}
                type="number"
                step="0.001"
                min="0"
                value={balance}
                onChange={(e) => setBalance(e.target.value)}
                placeholder={copy.balancePlaceholder}
                dir="ltr"
                data-testid={`input-account-balance-${bankRequestId}`}
              />
            </div>
          </div>
          <div className="found-account-form-actions">
            <button
              type="button"
              className="button outline small"
              onClick={() => setOpenForm(false)}
              disabled={saving}
            >
              {copy.deleteDataCancel}
            </button>
            <button
              type="submit"
              className="button small"
              disabled={saving}
              data-testid={`button-save-account-${bankRequestId}`}
            >
              {saving ? copy.saving : copy.saveAccount}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
