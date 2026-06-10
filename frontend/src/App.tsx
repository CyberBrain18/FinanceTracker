import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  api,
  type CreateTransactionPayload,
  type Transaction,
  type TransactionFilters,
  type TransactionsSummary,
} from './lib/api';

const defaultFormState: CreateTransactionPayload = {
  title: '',
  amount: 0,
  category: '',
  date: '',
};

const App = (): JSX.Element => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<TransactionsSummary | null>(null);
  const [filters, setFilters] = useState<TransactionFilters>({});
  const [formData, setFormData] = useState<CreateTransactionPayload>(defaultFormState);
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const hasFilters = useMemo(
    () => Boolean(filters.category || filters.from || filters.to),
    [filters.category, filters.from, filters.to]
  );

  const loadData = async (activeFilters: TransactionFilters): Promise<void> => {
    setLoading(true);
    setError(null);

    try {
      const [list, summaryData] = await Promise.all([
        api.getTransactions(activeFilters),
        api.getSummary(activeFilters),
      ]);

      setTransactions(list);
      setSummary(summaryData);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData(filters);
  }, []);

  const handleCreate = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();

    if (!formData.title.trim() || !formData.category.trim()) {
      setError('Title and category are required');
      return;
    }

    if (Number.isNaN(formData.amount)) {
      setError('Amount must be a valid number');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await api.createTransaction({
        title: formData.title.trim(),
        amount: Number(formData.amount),
        category: formData.category.trim(),
        ...(formData.date ? { date: formData.date } : {}),
      });

      setFormData(defaultFormState);
      await loadData(filters);
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : 'Failed to create transaction');
    } finally {
      setSaving(false);
    }
  };

  const handleApplyFilters = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    void loadData(filters);
  };

  return (
    <div className="container">
      <h1>Snippet Vault Transactions</h1>

      <section className="card">
        <h2>Create transaction</h2>
        <form onSubmit={handleCreate}>
          <input
            placeholder="Title"
            value={formData.title}
            onChange={(event) => setFormData((prev) => ({ ...prev, title: event.target.value }))}
          />
          <input
            type="number"
            placeholder="Amount"
            value={Number.isNaN(formData.amount) ? '' : formData.amount}
            onChange={(event) =>
              setFormData((prev) => ({ ...prev, amount: Number(event.target.value) }))
            }
          />
          <input
            placeholder="Category"
            value={formData.category}
            onChange={(event) => setFormData((prev) => ({ ...prev, category: event.target.value }))}
          />
          <input
            type="date"
            value={formData.date ?? ''}
            onChange={(event) => setFormData((prev) => ({ ...prev, date: event.target.value }))}
          />
          <button type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Add Transaction'}
          </button>
        </form>
      </section>

      <section className="card">
        <h2>Filters</h2>
        <form onSubmit={handleApplyFilters}>
          <input
            placeholder="Category"
            value={filters.category ?? ''}
            onChange={(event) => setFilters((prev) => ({ ...prev, category: event.target.value }))}
          />
          <input
            type="date"
            value={filters.from ?? ''}
            onChange={(event) => setFilters((prev) => ({ ...prev, from: event.target.value }))}
          />
          <input
            type="date"
            value={filters.to ?? ''}
            onChange={(event) => setFilters((prev) => ({ ...prev, to: event.target.value }))}
          />
          <button type="submit" disabled={loading}>
            Apply Filters
          </button>
        </form>
      </section>

      {error ? <p className="error">{error}</p> : null}

      <section className="card">
        <h2>Summary {hasFilters ? '(Filtered)' : '(All)'}</h2>
        {summary ? (
          <div className="summary-grid">
            <div>
              <p>Total transactions: {summary.totalTransactions}</p>
              <p>Total amount: {summary.totalAmount}</p>
            </div>
            <div>
              <p>By category:</p>
              <ul>
                {Object.entries(summary.byCategory).map(([category, total]) => (
                  <li key={category}>
                    {category}: {total}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <p>{loading ? 'Loading summary...' : 'No summary data'}</p>
        )}
      </section>

      <section className="card">
        <h2>Transactions</h2>
        {loading ? (
          <p>Loading transactions...</p>
        ) : transactions.length === 0 ? (
          <p>No transactions found.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Amount</th>
                <th>Category</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((transaction) => (
                <tr key={transaction.id}>
                  <td>{transaction.title}</td>
                  <td>{transaction.amount}</td>
                  <td>{transaction.category}</td>
                  <td>{new Date(transaction.date).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
};

export default App;
