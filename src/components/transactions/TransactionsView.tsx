import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  ArrowUpDown,
  Download,
  Edit2,
  Trash2,
  ArrowDownLeft,
  ArrowUpRight,
  Receipt,
} from 'lucide-react';
import { useHunter } from '../../context/HunterContext';
import { Transaction, TransactionType } from '../../types';
import { formatINR, formatDate } from '../../lib/formatters';
import { Button } from '../common/Button';
import { PageHeader } from '../common/PageHeader';
import { HunterHeroCard } from '../common/HunterHeroCard';
import { TransactionFormModal } from './TransactionFormModal';
import { DeleteConfirmModal } from './DeleteConfirmModal';

export const TransactionsView: React.FC = () => {
  const {
    transactions,
    deleteTransaction,
    exportTransactionsCSV,
    metrics,
  } = useHunter();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | TransactionType>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [deletingTransaction, setDeletingTransaction] = useState<Transaction | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filteredTransactions = useMemo(() => {
    return transactions
      .filter((t) => {
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchNote = t.note?.toLowerCase().includes(q);
          const matchCategory = t.category.toLowerCase().includes(q);
          const matchAmount = String(t.amount).includes(q);
          if (!matchNote && !matchCategory && !matchAmount) return false;
        }

        if (filterType !== 'all' && t.transaction_type !== filterType) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        const timeA = new Date(a.transaction_date).getTime();
        const timeB = new Date(b.transaction_date).getTime();
        return sortOrder === 'newest' ? timeB - timeA : timeA - timeB;
      });
  }, [transactions, searchQuery, filterType, sortOrder]);

  const handleEdit = (tx: Transaction) => {
    setEditingTransaction(tx);
    setIsFormOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingTransaction) return;
    setIsDeleting(true);
    try {
      await deleteTransaction(deletingTransaction.id);
      setDeletingTransaction(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-4 pb-12 max-w-lg mx-auto">
      <PageHeader
        title="History & Ledger"
        subtitle="Every deposit & bike expenditure recorded"
        icon={<Receipt className="w-4 h-4" />}
        right={
          <div className="flex items-center gap-2">
            <button
              onClick={exportTransactionsCSV}
              title="Export CSV"
              className="w-9 h-9 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-[#133B6B] hover:border-[#133B6B]/40 active:scale-95 transition-all tap-highlight shadow-sm"
            >
              <Download className="w-4 h-4" />
            </button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setEditingTransaction(null);
                setIsFormOpen(true);
              }}
              icon={<Plus className="w-4 h-4 stroke-[3]" />}
            >
              Add
            </Button>
          </div>
        }
      />

      {/* Unified Hunter 350 Tank Summary Hero Card */}
      <HunterHeroCard
        footer={
          <div className="grid grid-cols-3 divide-x divide-white/15">
            <div className="px-3 py-3 text-center">
              <p className="text-[10px] text-white/70 uppercase tracking-wide mb-0.5">Deposits (+)</p>
              <p className="text-xs font-bold font-mono text-white">{formatINR(metrics.totalDeposits)}</p>
            </div>
            <div className="px-3 py-3 text-center">
              <p className="text-[10px] text-white/70 uppercase tracking-wide mb-0.5">Expenses (-)</p>
              <p className="text-xs font-bold font-mono text-[#FFC700]">{formatINR(metrics.totalWithdrawals)}</p>
            </div>
            <div className="px-3 py-3 text-center">
              <p className="text-[10px] text-white/70 uppercase tracking-wide mb-0.5">Cash in Hand</p>
              <p className="text-xs font-bold font-mono text-white">{formatINR(metrics.cashInHand)}</p>
            </div>
          </div>
        }
      >
        <div className="px-5 py-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-white/75 uppercase tracking-wider">Net Ledger Balance</p>
            <p className="text-2xl font-black font-mono text-[#FFC700] mt-0.5">
              {formatINR(metrics.currentBalance)}
            </p>
          </div>
          <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-white/15 text-white border border-white/20">
            {transactions.length} Entries
          </span>
        </div>
      </HunterHeroCard>

      {/* Filter Chips & Search Bar */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes, category, amount..."
            className="w-full bg-white border border-slate-200 rounded-2xl pl-10 pr-4 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#133B6B] transition-all shadow-sm"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          <button
            onClick={() => setFilterType('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all tap-highlight ${
              filterType === 'all'
                ? 'bg-[#133B6B] text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:border-[#133B6B]/40'
            }`}
          >
            All ({transactions.length})
          </button>
          <button
            onClick={() => setFilterType('deposit')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all tap-highlight ${
              filterType === 'deposit'
                ? 'bg-[#133B6B] text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:border-[#133B6B]/40'
            }`}
          >
            Deposits (+)
          </button>
          <button
            onClick={() => setFilterType('withdrawal')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all tap-highlight ${
              filterType === 'withdrawal'
                ? 'bg-[#D93829] text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:border-[#D93829]/40'
            }`}
          >
            Expenses (-)
          </button>

          <button
            onClick={() => setSortOrder(sortOrder === 'newest' ? 'oldest' : 'newest')}
            className="ml-auto flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-600 hover:text-[#133B6B] shrink-0 tap-highlight shadow-sm"
          >
            <ArrowUpDown className="w-3 h-3" />
            <span>{sortOrder === 'newest' ? 'New' : 'Old'}</span>
          </button>
        </div>
      </div>

      {/* Transaction Feed */}
      <div className="space-y-2">
        {filteredTransactions.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center text-slate-400 text-xs shadow-card">
            No transactions found.
          </div>
        ) : (
          filteredTransactions.map((tx) => {
            const isDeposit = tx.transaction_type === 'deposit';
            return (
              <div
                key={tx.id}
                className="bg-white border border-slate-200 rounded-2xl p-3.5 flex items-center gap-3 transition-all active:scale-[0.99] tap-highlight shadow-card"
              >
                <div
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                    isDeposit
                      ? 'bg-[#EDF2F9] text-[#133B6B] border border-[#133B6B]/15'
                      : 'bg-[#FFF1EF] text-[#D93829] border border-[#D93829]/15'
                  }`}
                >
                  {isDeposit ? (
                    <ArrowDownLeft className="w-5 h-5 stroke-[2.5]" />
                  ) : (
                    <ArrowUpRight className="w-5 h-5 stroke-[2.5]" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <span className="text-sm font-bold text-[#102A4C] truncate block">
                    {tx.category}
                  </span>
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                    <span>{formatDate(tx.transaction_date, 'short')}</span>
                    {tx.note && (
                      <>
                        <span>•</span>
                        <span className="truncate text-slate-600">{tx.note}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span
                    className={`font-mono font-black text-sm ${
                      isDeposit ? 'text-[#133B6B]' : 'text-[#D93829]'
                    }`}
                  >
                    {isDeposit ? '+' : '-'}
                    {formatINR(tx.amount)}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleEdit(tx)}
                      className="p-1 text-slate-400 hover:text-[#133B6B] rounded tap-highlight"
                      title="Edit"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => setDeletingTransaction(tx)}
                      className="p-1 text-slate-400 hover:text-[#D93829] rounded tap-highlight"
                      title="Delete"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <TransactionFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingTransaction(null);
        }}
        editTransactionData={editingTransaction}
      />

      <DeleteConfirmModal
        isOpen={Boolean(deletingTransaction)}
        onClose={() => setDeletingTransaction(null)}
        onConfirm={handleConfirmDelete}
        transaction={deletingTransaction}
        isDeleting={isDeleting}
      />
    </div>
  );
};
