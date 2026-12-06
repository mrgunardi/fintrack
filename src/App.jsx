import React, { useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import "./style.css";

const supabase = createClient(
  "https://zqikaotwsuacuutixhzs.supabase.co",
  "sb_publishable_0DlczuVbtGlIr8F0Yx876A_NhZrTpQK"
);

const money = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(value || 0);

const categories = [
  "Makanan", "Transportasi", "Belanja", "Tagihan",
  "Kesehatan", "Hiburan", "Gaji", "Bonus",
  "Tabungan", "Lainnya"
];

export default function App() {
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignup, setIsSignup] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [savingsGoals, setSavingsGoals] = useState([]);
  const [savingsDeposits, setSavingsDeposits] = useState([]);
  const [goalName, setGoalName] = useState("");
  const [goalAmount, setGoalAmount] = useState("");
  const [goalDeadline, setGoalDeadline] = useState("");
  const [depositAmount, setDepositAmount] = useState("");
  const [selectedGoal, setSelectedGoal] = useState("");
  const [savingsLoading, setSavingsLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [activePage, setActivePage] = useState("dashboard");
  const [type, setType] = useState("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Makanan");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(
    new Date().toISOString().slice(0, 10)
  );

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => setSession(newSession)
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) loadTransactions();
  }, [session]);
  useEffect(() => {
  if (session) {
    loadSavings();
  } else {
    setSavingsGoals([]);
    setSavingsDeposits([]);
  }
}, [session]);

async function loadSavings() {
  setSavingsLoading(true);

  const { data: goals, error: goalsError } = await supabase
    .from("savings_goals")
    .select("*")
    .order("created_at", { ascending: false });

  const { data: deposits, error: depositsError } = await supabase
    .from("savings_deposits")
    .select("*")
    .order("deposit_date", { ascending: false });

  if (goalsError) {
    setMessage(goalsError.message);
  } else {
    setSavingsGoals(goals || []);
  }

  if (depositsError) {
    setMessage(depositsError.message);
  } else {
    setSavingsDeposits(deposits || []);
  }

  setSavingsLoading(false);
}

  async function loadTransactions() {
    setLoading(true);

    const { data, error } = await supabase
      .from("transactions")
      .select("*")
      .order("transaction_date", { ascending: false });

    if (error) {
      setMessage(error.message);
    } else {
      setTransactions(data || []);
    }

    setLoading(false);
  }
  
async function addSavingsGoal(e) {
  e.preventDefault();

  if (!goalName.trim() || Number(goalAmount) <= 0) {
    setMessage("Isi nama dan nominal target dengan benar.");
    return;
  }

  setSavingsLoading(true);

  const { error } = await supabase
    .from("savings_goals")
    .insert({
      name: goalName.trim(),
      target_amount: Number(goalAmount),
      deadline: goalDeadline || null
    });

  setSavingsLoading(false);

  if (error) {
    setMessage(error.message);
    return;
  }

  setGoalName("");
  setGoalAmount("");
  setGoalDeadline("");
  setMessage("Target tabungan berhasil dibuat!");

  await loadSavings();
}

async function addSavingsDeposit(e) {
  e.preventDefault();

  if (!selectedGoal || Number(depositAmount) <= 0) {
    setMessage("Pilih target dan isi jumlah setoran.");
    return;
  }

  setSavingsLoading(true);

  const { error } = await supabase
    .from("savings_deposits")
    .insert({
      goal_id: selectedGoal,
      amount: Number(depositAmount)
    });

  setSavingsLoading(false);

  if (error) {
    setMessage(error.message);
    return;
  }
  
async function deleteSavingsGoal(goalId) {
  window.alert("Fungsi hapus berhasil dipanggil!");

  const confirmed = window.confirm(
    "Yakin ingin menghapus target ini beserta seluruh riwayat setorannya?"
  );

  if (!confirmed) return;

  setSavingsLoading(true);

  const { error: depositsError } = await supabase
    .from("savings_deposits")
    .delete()
    .eq("goal_id", goalId);

  if (depositsError) {
    window.alert("Gagal menghapus setoran: " + depositsError.message);
    setSavingsLoading(false);
    return;
  }

  const { error } = await supabase
    .from("savings_goals")
    .delete()
    .eq("id", goalId);

  if (error) {
    window.alert("Gagal menghapus target: " + error.message);
    setSavingsLoading(false);
    return;
  }

  window.alert("Target tabungan berhasil dihapus!");
  await loadSavings();
  setSavingsLoading(false);
}


  async function handleAuth(e) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const result = isSignup
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });

    setLoading(false);

    if (result.error) {
      setMessage(result.error.message);
    } else if (isSignup && !result.data.session) {
      setMessage("Pendaftaran berhasil. Periksa email untuk konfirmasi.");
    } else {
      setMessage("Berhasil!");
    }
  }

  async function addTransaction(e) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    const { error } = await supabase.from("transactions").insert({
      type,
      amount: Number(amount),
      category,
      description,
      transaction_date: date
    });

    setSaving(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    setAmount("");
    setDescription("");
    setMessage("Transaksi berhasil disimpan!");
    setShowForm(false);
    await loadTransactions();
  }

  async function deleteTransaction(id) {
    if (!window.confirm("Hapus transaksi ini?")) return;

    const { error } = await supabase
      .from("transactions")
      .delete()
      .eq("id", id);

    if (error) {
      setMessage(error.message);
      return;
    }

    setMessage("Transaksi berhasil dihapus.");
    await loadTransactions();
  }

  async function logout() {
    await supabase.auth.signOut();
    setTransactions([]);
  }

  const income = transactions
    .filter((item) => item.type === "income")
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const expense = transactions
    .filter((item) => item.type === "expense")
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const balance = income - expense;

  const monthlyData = useMemo(() => {
    const result = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - i);

      const year = d.getFullYear();
      const month = d.getMonth();

      const items = transactions.filter((item) => {
        const date = new Date(item.transaction_date + "T00:00:00");
        return date.getFullYear() === year && date.getMonth() === month;
      });

      result.push({
        label: d.toLocaleDateString("id-ID", { month: "short" }),
        income: items
          .filter((item) => item.type === "income")
          .reduce((sum, item) => sum + Number(item.amount), 0),
        expense: items
          .filter((item) => item.type === "expense")
          .reduce((sum, item) => sum + Number(item.amount), 0)
      });
    }

    return result;
  }, [transactions]);

  const expenseCategories = useMemo(() => {
    const totals = {};

    transactions
      .filter((item) => item.type === "expense")
      .forEach((item) => {
        totals[item.category] =
          (totals[item.category] || 0) + Number(item.amount);
      });

    return Object.entries(totals)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [transactions]);

  const totalExpenseCategory = expenseCategories.reduce(
    (sum, item) => sum + item.value, 0
  );

  const colors = [
    "#16845B", "#E5A443", "#5489C7",
    "#9A70C5", "#E16C72", "#65A9A0",
    "#9B9B9B"
  ];

  const donutStyle = {
    background: totalExpenseCategory
      ? `conic-gradient(${expenseCategories.map((item, i) => {
          const start = expenseCategories
            .slice(0, i)
            .reduce((sum, x) => sum + x.value, 0) /
            totalExpenseCategory * 100;
          const end = start + item.value / totalExpenseCategory * 100;
          return `${colors[i % colors.length]} ${start}% ${end}%`;
        }).join(", ")})`
      : "#E9EEE9"
  };

  const maxChart = Math.max(
    1,
    ...monthlyData.flatMap((item) => [item.income, item.expense])
  );

  if (!authReady) {
    return <div className="loading-screen">Memuat DuitAfy...</div>;
  }

  if (!session) {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <div className="wallet-logo">V</div>
          <h1>DuitAfy</h1>
          <p className="muted">Kelola uang, wujudkan impian.</p>

          <form onSubmit={handleAuth}>
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              required
            />

            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              minLength="6"
              required
            />

            <button className="primary-button" disabled={loading}>
              {loading ? "Memproses..." : isSignup ? "Daftar Akun" : "Masuk"}
            </button>
          </form>

          <p className="switch-auth">
            {isSignup ? "Sudah punya akun?" : "Belum punya akun?"}
            <button onClick={() => {
              setIsSignup(!isSignup);
              setMessage("");
            }}>
              {isSignup ? "Masuk" : "Daftar"}
            </button>
          </p>

          {message && <p className="notice">{message}</p>}
        </section>
      </main>
    );
  }

  return (
    <main className="app-page">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">V</div>
          <div>
            <strong>DuitAfy</strong>
            <small>Personal Finance</small>
          </div>
        </div>

        <p className="nav-label">MENU UTAMA</p>

        <button
          className={activePage === "dashboard" ? "nav-item active" : "nav-item"}
          onClick={() => setActivePage("dashboard")}
        >
          <span>▦</span> Dashboard
        </button>

        <button
          className={activePage === "transactions" ? "nav-item active" : "nav-item"}
          onClick={() => setActivePage("transactions")}
        >
          <span>↔</span> Transaksi
        </button>
        
        <button
          className={activePage === "savings" ? "nav-item active" : "nav-item"}
          onClick={() => setActivePage("savings")}
        >
          <span>◎</span> Target Tabungan
        </button>
        

        <p className="nav-label">KEUANGAN</p>

        <button
          className={activePage === "analysis" ? "nav-item active" : "nav-item"}
          onClick={() => setActivePage("analysis")}
        >
          <span>◔</span> Analisis
        </button>

        <div className="sidebar-bottom">
          <div className="user-box">
            <div className="avatar">
              {(session.user.email || "U")[0].toUpperCase()}
            </div>
            <div className="user-info">
              <strong>Akun Saya</strong>
              <small>{session.user.email}</small>
            </div>
          </div>
          <button className="logout-button" onClick={logout}>
            Keluar dari akun
          </button>
        </div>
      </aside>

      <section className="main-content">
        <header className="topbar">
          <div>
            <p className="eyebrow">PERSONAL FINANCE DASHBOARD</p>
           
          <h1>
           {activePage === "dashboard" ? "Dashboard" :
            activePage === "transactions" ? "Transaksi" :
            activePage === "savings" ? "Target Tabungan" : "Analisis Keuangan"}
          </h1>
            
          </div>
          <button
            className="add-button"
            onClick={() => setShowForm(!showForm)}
          >
            + Tambah Transaksi
          </button>
        </header>

        {message && (
          <div className="notice dashboard-notice">
            {message}
            <button onClick={() => setMessage("")}>×</button>
          </div>
        )}

        {showForm && (
          <section className="panel form-panel">
            <div className="panel-heading">
              <div>
                <h2>Tambah Transaksi</h2>
                <p>Catat uang masuk atau uang keluar.</p>
              </div>
              <button className="close-button" onClick={() => setShowForm(false)}>×</button>
            </div>

            <form onSubmit={addTransaction} className="transaction-form">
              <div>
                <label>Jenis transaksi</label>
                <select value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="expense">Pengeluaran</option>
                  <option value="income">Pemasukan</option>
                </select>
              </div>

              <div>
                <label>Jumlah (Rupiah)</label>
                <input
                  type="number"
                  min="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Contoh: 50000"
                  required
                />
              </div>

              <div>
                <label>Kategori</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)}>
                  {categories.map((item) => <option key={item}>{item}</option>)}
                </select>
              </div>

              <div>
                <label>Tanggal</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              <div className="wide-field">
                <label>Keterangan</label>
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Contoh: Makan siang"
                />
              </div>

              <button className="primary-button" disabled={saving}>
                {saving ? "Menyimpan..." : "Simpan Transaksi"}
              </button>
            </form>
          </section>
        )}

        {activePage === "dashboard" && (
          <>
            <section className="summary-grid">
              <article className="summary-card">
                <div className="summary-icon green">↗</div>
                <span>Total Pemasukan</span>
                <strong>{money(income)}</strong>
                <small>Seluruh transaksi masuk</small>
              </article>

              <article className="summary-card">
                <div className="summary-icon orange">↘</div>
                <span>Total Pengeluaran</span>
                <strong>{money(expense)}</strong>
                <small>Seluruh transaksi keluar</small>
              </article>

              <article className="summary-card balance-card">
                <div className="summary-icon dark">◈</div>
                <span>Sisa Saldo</span>
                <strong>{money(balance)}</strong>
                <small>Pemasukan dikurangi pengeluaran</small>
              </article>
            </section>

            <section className="charts-grid">
              <article className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>Arus Kas</h2>
                    <p>Ringkasan enam bulan terakhir</p>
                  </div>
                  <span className="chart-tag">6 Bulan</span>
                </div>

                <div className="legend">
                  <span><i className="dot income-dot"></i> Pemasukan</span>
                  <span><i className="dot expense-dot"></i> Pengeluaran</span>
                </div>

                <div className="bar-chart">
                  {monthlyData.map((item) => (
                    <div className="bar-group" key={item.label}>
                      <div className="bars">
                        <div
                          className="bar income-bar"
                          style={{ height: `${Math.max(3, item.income / maxChart * 100)}%` }}
                          title={money(item.income)}
                        />
                        <div
                          className="bar expense-bar"
                          style={{ height: `${Math.max(3, item.expense / maxChart * 100)}%` }}
                          title={money(item.expense)}
                        />
                      </div>
                      <small>{item.label}</small>
                    </div>
                  ))}
                </div>
              </article>

              <article className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>Pengeluaran per Kategori</h2>
                    <p>Distribusi seluruh pengeluaran</p>
                  </div>
                </div>

                <div className="donut-area">
                  <div className="donut" style={donutStyle}>
                    <div className="donut-hole">
                      <small>Total Keluar</small>
                      <strong>{money(expense)}</strong>
                    </div>
                  </div>
                </div>

                <div className="category-legend">
                  {expenseCategories.length === 0 ? (
                    <p className="muted">Belum ada data pengeluaran.</p>
                  ) : expenseCategories.map((item, i) => (
                    <div className="category-row" key={item.name}>
                      <span>
                        <i className="dot" style={{ background: colors[i % colors.length] }}></i>
                        {item.name}
                      </span>
                      <strong>{money(item.value)}</strong>
                    </div>
                  ))}
                </div>
              </article>
            </section>

            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>Transaksi Terbaru</h2>
                  <p>Aktivitas keuangan terakhir kamu</p>
                </div>
                <button className="text-button" onClick={() => setActivePage("transactions")}>
                  Lihat semua →
                </button>
              </div>
              <TransactionList
                transactions={transactions.slice(0, 5)}
                onDelete={deleteTransaction}
                money={money}
                loading={loading}
              />
            </section>
          </>
        )}

        {activePage === "transactions" && (
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>Semua Transaksi</h2>
                <p>Daftar seluruh pemasukan dan pengeluaran.</p>
              </div>
            </div>
            <TransactionList
              transactions={transactions}
              onDelete={deleteTransaction}
              money={money}
              loading={loading}
            />
          </section>
        )}
        
        {activePage === "savings" && (
          <>
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>Buat Target Tabungan</h2>
                  <p>Tentukan impian dan nominal tabunganmu.</p>
                </div>
              </div>

              <form onSubmit={addSavingsGoal} className="transaction-form">
                <div>
                  <label>Nama Target</label>
                  <input
                    type="text"
                    value={goalName}
                    onChange={(e) => setGoalName(e.target.value)}
                    placeholder="Contoh: Beli Laptop"
                    required
                  />
                </div>

                <div>
                  <label>Nominal Target (Rp)</label>
                  <input
                    type="number"
                    min="1"
                    value={goalAmount}
                    onChange={(e) => setGoalAmount(e.target.value)}
                    placeholder="Contoh: 5000000"
                    required
                  />
                </div>

                <div>
                  <label>Tanggal Target (Opsional)</label>
                  <input
                    type="date"
                    value={goalDeadline}
                    onChange={(e) => setGoalDeadline(e.target.value)}
                  />
                </div>

                <button className="primary-button" disabled={savingsLoading}>
                  Buat Target Tabungan
                </button>
              </form>
            </section>

            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>Tambah Setoran</h2>
                  <p>Catat uang yang kamu masukkan ke tabungan.</p>
                </div>
              </div>

              {savingsGoals.length === 0 ? (
                <p>Buat target tabungan terlebih dahulu.</p>
              ) : (
                <form onSubmit={addSavingsDeposit} className="transaction-form">
                  <div>
                    <label>Pilih Target</label>
                    <select
                      value={selectedGoal}
                      onChange={(e) => setSelectedGoal(e.target.value)}
                      required
                    >
                      <option value="">Pilih target tabungan</option>
                      {savingsGoals.map((goal) => (
                        <option key={goal.id} value={goal.id}>
                          {goal.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label>Jumlah Setoran (Rp)</label>
                    <input
                      type="number"
                      min="1"
                      value={depositAmount}
                      onChange={(e) => setDepositAmount(e.target.value)}
                      placeholder="Contoh: 100000"
                      required
                    />
                  </div>

                  <button className="primary-button" disabled={savingsLoading}>
                    Simpan Setoran
                  </button>
                </form>
              )}
            </section>

            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>Target Tabungan Saya</h2>
                  <p>Pantau perkembangan tabunganmu.</p>
                </div>
              </div>

              {savingsLoading ? (
                <p>Memuat data tabungan...</p>
              ) : savingsGoals.length === 0 ? (
                <p>Belum ada target tabungan.</p>
              ) : (
                <div className="summary-grid">
                  {savingsGoals.map((goal) => {
                    const saved = savingsDeposits
                      .filter((deposit) => deposit.goal_id === goal.id)
                      .reduce(
                        (total, deposit) => total + Number(deposit.amount),
                        0
                      );

                    const progress = Math.min(
                      100,
                      (saved / Number(goal.target_amount)) * 100
                    );

                    return (
                      <article className="summary-card" key={goal.id}>
                        <span>{goal.name}</span>
                        <strong>{money(saved)}</strong>
                        <small>dari {money(goal.target_amount)}</small>
                        <div className="progress-track">
                          <div
                            className="progress-fill"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                        <small>{progress.toFixed(1)}% tercapai</small>
                        {goal.deadline && (
                          <small>
                            Target: {new Date(
                              goal.deadline + "T00:00:00"
                            ).toLocaleDateString("id-ID")}
                          </small>
                        )}
                       
                        <button
                          className="delete-button"
                          onClick={() => deleteSavingsGoal(goal.id)}
                          disabled={savingsLoading}
                        >
                          Hapus Target
                        </button>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
                                    

        {activePage === "analysis" && (
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>Analisis Keuangan</h2>
                <p>Ringkasan berdasarkan transaksi yang tercatat.</p>
              </div>
            </div>
            <div className="analysis-grid">
              <div><span>Total transaksi</span><strong>{transactions.length}</strong></div>
              <div><span>Rata-rata pengeluaran</span><strong>{money(transactions.filter(x => x.type === "expense").length ? expense / transactions.filter(x => x.type === "expense").length : 0)}</strong></div>
              <div><span>Kategori pengeluaran</span><strong>{expenseCategories.length}</strong></div>
            </div>
            <h3>Pengeluaran berdasarkan kategori</h3>
            {expenseCategories.map((item, i) => (
              <div className="analysis-row" key={item.name}>
                <div className="analysis-row-label">
                  <span>{item.name}</span>
                  <strong>{money(item.value)}</strong>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${expense ? item.value / expense * 100 : 0}%`,
                      background: colors[i % colors.length]
                    }}
                  />
                </div>
              </div>
            ))}
            {expenseCategories.length === 0 && <p className="muted">Belum ada data untuk dianalisis.</p>}
          </section>
        )}

        <footer className="app-footer">
          DuitAfy © 2026 · Kelola uang, wujudkan impian.
        </footer>
      </section>
    </main>
  );
}

function TransactionList({ transactions, onDelete, money, loading }) {
  if (loading) return <p className="muted">Memuat transaksi...</p>;

  if (!transactions.length) {
    return <p className="muted empty-state">Belum ada transaksi. Tambahkan transaksi pertamamu.</p>;
  }

  return (
    <div className="transaction-list">
      {transactions.map((item) => (
        <article className="transaction-item" key={item.id}>
          <div className="transaction-symbol">
            {item.type === "income" ? "↗" : "↘"}
          </div>
          <div className="transaction-description">
            <strong>{item.category}</strong>
            <p>{item.description || "Tanpa keterangan"}</p>
            <small>
              {new Date(item.transaction_date + "T00:00:00").toLocaleDateString("id-ID", {
                day: "numeric", month: "short", year: "numeric"
              })}
            </small>
          </div>
          <div className="transaction-value">
            <strong className={item.type}>
              {item.type === "income" ? "+" : "-"}{money(Number(item.amount))}
            </strong>
            <button className="delete-button" onClick={() => onDelete(item.id)}>
              Hapus
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}    
