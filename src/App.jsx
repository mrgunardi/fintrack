
import React, { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  "https://zqikaotwsuacuutixhzs.supabase.co",
  "sb_publishable_0DlczuVbtGlIr8F0Yx876A_NhZrTpQK"
);

export default function App() {
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignup, setIsSignup] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [type, setType] = useState("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Makanan");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => setSession(session)
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) loadTransactions();
  }, [session]);

  async function loadTransactions() {
    const { data, error } = await supabase
      .from("transactions")
      .select("*")
      .order("transaction_date", { ascending: false });

    if (error) {
      setMessage(error.message);
      return;
    }

    setTransactions(data || []);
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
      setMessage("Pendaftaran berhasil. Silakan periksa email untuk konfirmasi.");
    } else {
      setMessage("Berhasil!");
    }
  }

  async function addTransaction(e) {
    e.preventDefault();

    const { error } = await supabase.from("transactions").insert({
      type,
      amount: Number(amount),
      category,
      description,
      transaction_date: date
    });

    if (error) {
      setMessage(error.message);
      return;
    }

    setAmount("");
    setDescription("");
    setMessage("Transaksi berhasil disimpan!");
    loadTransactions();
  }

  async function deleteTransaction(id) {
    const { error } = await supabase
      .from("transactions")
      .delete()
      .eq("id", id);

    if (error) {
      setMessage(error.message);
      return;
    }

    loadTransactions();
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

  const rupiah = (value) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(value);

  if (!session) {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <div className="brand-icon">F</div>
          <h1>FinTrack</h1>
          <p className="muted">Kelola keuanganmu dengan lebih mudah.</p>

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
              {loading
                ? "Memproses..."
                : isSignup
                ? "Daftar Akun"
                : "Masuk"}
            </button>
          </form>

          <p className="switch-auth">
            {isSignup ? "Sudah punya akun?" : "Belum punya akun?"}
            <button onClick={() => setIsSignup(!isSignup)}>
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
      <header className="topbar">
        <div>
          <h1>FinTrack</h1>
          <p>Keuangan lebih teratur, masa depan lebih baik.</p>
        </div>
        <button className="logout-button" onClick={logout}>
          Keluar
        </button>
      </header>

      <section className="welcome">
        <p>Selamat datang,</p>
        <h2>{session.user.email}</h2>
      </section>

      <section className="summary-grid">
        <article className="summary-card">
          <span>Total Pemasukan</span>
          <strong className="income">{rupiah(income)}</strong>
        </article>
        <article className="summary-card">
          <span>Total Pengeluaran</span>
          <strong className="expense">{rupiah(expense)}</strong>
        </article>
        <article className="summary-card balance-card">
          <span>Sisa Saldo</span>
          <strong>{rupiah(income - expense)}</strong>
        </article>
      </section>

      <section className="content-card">
        <h2>Tambah Transaksi</h2>
        <form onSubmit={addTransaction} className="transaction-form">
          <label>Jenis transaksi</label>
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="expense">Pengeluaran</option>
            <option value="income">Pemasukan</option>
          </select>

          <label>Jumlah (Rupiah)</label>
          <input
            type="number"
            min="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Contoh: 50000"
            required
          />

          <label>Kategori</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option>Makanan</option>
            <option>Transportasi</option>
            <option>Belanja</option>
            <option>Tagihan</option>
            <option>Gaji</option>
            <option>Bonus</option>
            <option>Tabungan</option>
            <option>Lainnya</option>
          </select>

          <label>Tanggal</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />

          <label>Keterangan</label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Contoh: Makan siang"
          />

          <button className="primary-button">Simpan Transaksi</button>
        </form>
        {message && <p className="notice">{message}</p>}
      </section>

      <section className="content-card">
        <h2>Riwayat Transaksi</h2>
        {transactions.length === 0 ? (
          <p className="muted">Belum ada transaksi. Silakan tambahkan transaksi pertama.</p>
        ) : (
          <div className="transaction-list">
            {transactions.map((item) => (
              <article className="transaction-item" key={item.id}>
                <div>
                  <strong>{item.category}</strong>
                  <p>{item.description || "Tanpa keterangan"}</p>
                  <small>{item.transaction_date}</small>
                </div>
                <div className="transaction-value">
                  <strong className={item.type}>
                    {item.type === "income" ? "+" : "-"}
                    {rupiah(Number(item.amount))}
                  </strong>
                  <button
                    className="delete-button"
                    onClick={() => deleteTransaction(item.id)}
                  >
                    Hapus
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <footer>FinTrack © 2026 · Catat keuangan, capai tujuan.</footer>
    </main>
  );
           }
      
