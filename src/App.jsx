import { useState, useEffect } from "react";

// ============================================================
// OOP LAYER - Pure JavaScript Classes (no React)
// ============================================================

// ABSTRACTION: Abstract base class - hides PIN storage details
class BankAccount {
  #pin; // Private field - true data hiding

  constructor(owner, accountNumber, initialBalance, pin) {
    if (new.target === BankAccount) {
      throw new Error("BankAccount is abstract - cannot instantiate directly.");
    }
    this.owner = owner;
    this.accountNumber = accountNumber;
    this._balance = initialBalance;
    this.#pin = String(pin);
    this.transactions = [
      { type: "Initial Deposit", amount: initialBalance, date: new Date().toLocaleDateString(), balance: initialBalance }
    ];
  }

  // ABSTRACTION: PIN verification without exposing the PIN
  verifyPin(inputPin) {
    return String(inputPin) === this.#pin;
  }

  // ABSTRACTION: PIN change without exposing current PIN
  changePin(oldPin, newPin) {
    if (!this.verifyPin(oldPin)) throw new Error("Incorrect current PIN.");
    if (String(newPin).length !== 4) throw new Error("PIN must be 4 digits.");
    this.#pin = String(newPin);
    return true;
  }

  get balance() { return this._balance; }

  deposit(amount) {
    if (amount <= 0) throw new Error("Deposit amount must be positive.");
    this._balance += amount;
    this._logTransaction("Deposit", amount);
    return this._balance;
  }

  withdraw(amount) {
    if (amount <= 0) throw new Error("Withdrawal amount must be positive.");
    if (amount > this._balance) throw new Error("Insufficient funds.");
    this._balance -= amount;
    this._logTransaction("Withdrawal", -amount);
    return this._balance;
  }

  _logTransaction(type, amount) {
    this.transactions.unshift({
      type,
      amount,
      date: new Date().toLocaleDateString(),
      balance: this._balance
    });
  }

  // POLYMORPHISM: Abstract method - subclasses MUST override
  calculateInterest() {
    throw new Error(`calculateInterest() must be implemented by ${this.constructor.name}`);
  }

  applyInterest() {
    const interest = this.calculateInterest();
    this._balance += interest;
    this._logTransaction(`Interest (${this.constructor.name})`, interest);
    return interest;
  }

  getAccountType() {
    return this.constructor.name;
  }

  getSummary() {
    return {
      owner: this.owner,
      accountNumber: this.accountNumber,
      type: this.getAccountType(),
      balance: this._balance,
      interestRate: this.interestRate,
    };
  }
}

// POLYMORPHISM: SavingsAccount overrides calculateInterest
class SavingsAccount extends BankAccount {
  constructor(owner, accountNumber, initialBalance, pin, interestRate = 0.05) {
    super(owner, accountNumber, initialBalance, pin);
    this.interestRate = interestRate;
    this.minBalance = 500;
  }

  // POLYMORPHISM: Higher interest, but requires minimum balance
  calculateInterest() {
    if (this._balance < this.minBalance) {
      return 0; // No interest if below minimum
    }
    return parseFloat((this._balance * this.interestRate).toFixed(2));
  }

  withdraw(amount) {
    if (this._balance - amount < this.minBalance) {
      throw new Error(`Savings accounts require a minimum balance of $${this.minBalance}.`);
    }
    return super.withdraw(amount);
  }
}

// POLYMORPHISM: CheckingAccount overrides calculateInterest differently
class CheckingAccount extends BankAccount {
  constructor(owner, accountNumber, initialBalance, pin, interestRate = 0.01, overdraftLimit = 500) {
    super(owner, accountNumber, initialBalance, pin);
    this.interestRate = interestRate;
    this.overdraftLimit = overdraftLimit;
  }

  // POLYMORPHISM: Lower interest rate, flat fee deducted
  calculateInterest() {
    const interest = parseFloat((this._balance * this.interestRate).toFixed(2));
    const maintenanceFee = 5.00;
    return parseFloat((interest - maintenanceFee).toFixed(2));
  }

  // Checking accounts allow overdraft
  withdraw(amount) {
    if (amount <= 0) throw new Error("Amount must be positive.");
    if (this._balance - amount < -this.overdraftLimit) {
      throw new Error(`Overdraft limit of $${this.overdraftLimit} exceeded.`);
    }
    this._balance -= amount;
    this._logTransaction("Withdrawal", -amount);
    return this._balance;
  }
}

// ============================================================
// DEMO DATA - Pre-seeded accounts
// ============================================================
const demoAccounts = [
  new SavingsAccount("Alice Johnson", "SAV-0042", 3200, "1234", 0.05),
  new CheckingAccount("Bob Martinez", "CHK-0091", 1500, "5678", 0.01, 500),
];

// ============================================================
// REACT UI
// ============================================================
const COLORS = {
  navy: "#0F172A",
  slate: "#1E293B",
  card: "#1A2540",
  savings: "#10B981",
  checking: "#6366F1",
  gold: "#F59E0B",
  danger: "#EF4444",
  text: "#F1F5F9",
  muted: "#94A3B8",
  border: "#2D3F60",
};

const fmt = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

const Tag = ({ type }) => (
  <span style={{
    background: type === "SavingsAccount" ? "#10B98122" : "#6366F122",
    color: type === "SavingsAccount" ? COLORS.savings : COLORS.checking,
    border: `1px solid ${type === "SavingsAccount" ? COLORS.savings : COLORS.checking}`,
    borderRadius: 20, padding: "2px 12px", fontSize: 11, fontWeight: 700,
    letterSpacing: 1, textTransform: "uppercase"
  }}>{type === "SavingsAccount" ? "Savings" : "Checking"}</span>
);

const Alert = ({ msg, type = "error", onClose }) => (
  <div style={{
    background: type === "error" ? "#EF444422" : "#10B98122",
    border: `1px solid ${type === "error" ? COLORS.danger : COLORS.savings}`,
    color: type === "error" ? "#FCA5A5" : "#6EE7B7",
    borderRadius: 8, padding: "10px 16px", fontSize: 13,
    display: "flex", justifyContent: "space-between", alignItems: "center",
    marginBottom: 12
  }}>
    <span>{msg}</span>
    {onClose && <button onClick={onClose} style={{ background: "none", border: "none", color: "inherit", cursor: "pointer", fontSize: 16 }}>x</button>}
  </div>
);

const Input = ({ label, ...props }) => (
  <div style={{ marginBottom: 14 }}>
    <label style={{ display: "block", color: COLORS.muted, fontSize: 12, marginBottom: 4, fontWeight: 600, letterSpacing: 0.5 }}>{label}</label>
    <input {...props} style={{
      width: "100%", background: "#0F172A", border: `1px solid ${COLORS.border}`,
      borderRadius: 8, padding: "10px 12px", color: COLORS.text, fontSize: 14,
      outline: "none", boxSizing: "border-box", ...props.style
    }} />
  </div>
);

const Btn = ({ children, variant = "primary", ...props }) => {
  const bg = variant === "primary" ? COLORS.checking
    : variant === "success" ? COLORS.savings
    : variant === "gold" ? COLORS.gold
    : variant === "danger" ? COLORS.danger
    : "#2D3F60";
  return (
    <button {...props} style={{
      background: bg, color: variant === "gold" ? "#000" : "#fff",
      border: "none", borderRadius: 8, padding: "10px 18px", fontWeight: 700,
      fontSize: 13, cursor: "pointer", transition: "opacity .15s",
      ...props.style
    }}
    onMouseOver={e => e.currentTarget.style.opacity = "0.85"}
    onMouseOut={e => e.currentTarget.style.opacity = "1"}
    >{children}</button>
  );
};

// ============================================================
// LOGIN PANEL
// ============================================================
function LoginPanel({ accounts, onLogin }) {
  const [accNum, setAccNum] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");

  const handle = () => {
    const acc = accounts.find(a => a.accountNumber === accNum.trim());
    if (!acc) return setError("Account number not found.");
    if (!acc.verifyPin(pin)) return setError("Incorrect PIN. Try again.");
    onLogin(acc);
  };

  return (
    <div style={{ minHeight: "100vh", background: COLORS.navy, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Inter', system-ui, sans-serif" }}>
      <div style={{ width: 380, background: COLORS.card, borderRadius: 16, padding: 36, border: `1px solid ${COLORS.border}`, boxShadow: "0 24px 60px #00000088" }}>
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: 4, color: COLORS.checking, marginBottom: 8 }}>BANK</div>
          <h1 style={{ color: COLORS.text, fontSize: 22, fontWeight: 800, margin: 0 }}>OOP BankSim</h1>
          <p style={{ color: COLORS.muted, fontSize: 13, marginTop: 6 }}>Polymorphism - Abstraction Demo</p>
        </div>
        {error && <Alert msg={error} onClose={() => setError("")} />}
        <Input label="Account Number" value={accNum} onChange={e => setAccNum(e.target.value)} placeholder="e.g. SAV-0042" />
        <Input label="PIN" type="password" value={pin} onChange={e => setPin(e.target.value)} placeholder="4-digit PIN" maxLength={4} />
        <Btn style={{ width: "100%", marginTop: 4, padding: 12 }} onClick={handle}>Sign In </Btn>
        <div style={{ marginTop: 20, background: "#0F172A", borderRadius: 10, padding: 14, fontSize: 12, color: COLORS.muted }}>
          <div style={{ fontWeight: 700, color: COLORS.text, marginBottom: 8 }}>Demo Accounts</div>
          <div style={{ marginBottom: 4 }}>[S] <b>SAV-0042</b> - Savings - PIN: <code style={{ color: COLORS.gold }}>1234</code></div>
          <div>[C] <b>CHK-0091</b> - Checking - PIN: <code style={{ color: COLORS.gold }}>5678</code></div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// CODE VIEWER
// ============================================================
const codeSnippets = {
  abstraction: `// ABSTRACTION - Private PIN using JS private fields (#)
class BankAccount {
  #pin; // Truly private - inaccessible outside class

  constructor(owner, accNum, balance, pin) {
    if (new.target === BankAccount)
      throw new Error("Cannot instantiate abstract class!");
    this.owner = owner;
    this._balance = balance;
    this.#pin = String(pin); // Stored securely
  }

  // Public interface - PIN never exposed
  verifyPin(inputPin) {
    return String(inputPin) === this.#pin;
  }

  changePin(oldPin, newPin) {
    if (!this.verifyPin(oldPin))
      throw new Error("Incorrect current PIN.");
    this.#pin = String(newPin);
    return true;
  }
}`,

  polymorphism: `// POLYMORPHISM - Each subclass overrides calculateInterest()

class SavingsAccount extends BankAccount {
  calculateInterest() {
    // 5% rate, only if balance >= $500 minimum
    if (this._balance < this.minBalance) return 0;
    return +(this._balance * 0.05).toFixed(2);
  }
}

class CheckingAccount extends BankAccount {
  calculateInterest() {
    // 1% rate minus $5 maintenance fee
    const interest = +(this._balance * 0.01).toFixed(2);
    return +(interest - 5.00).toFixed(2);
  }
}

// Polymorphic dispatch - same call, different behavior!
function applyInterestToAll(accounts) {
  accounts.forEach(acc => {
    const earned = acc.calculateInterest(); //  polymorphic
    console.log(\`\${acc.constructor.name}: \${earned}\`);
  });
}`,

  inheritance: `// INHERITANCE - CheckingAccount extends BankAccount
class CheckingAccount extends BankAccount {
  constructor(owner, accNum, balance, pin,
              interestRate = 0.01, overdraftLimit = 500) {
    super(owner, accNum, balance, pin); // calls parent
    this.interestRate = interestRate;
    this.overdraftLimit = overdraftLimit;
  }

  // Override withdraw to allow overdraft
  withdraw(amount) {
    if (this._balance - amount < -this.overdraftLimit)
      throw new Error("Overdraft limit exceeded.");
    this._balance -= amount;
    this._logTransaction("Withdrawal", -amount);
    return this._balance;
  }
}`
};

function CodeViewer() {
  const [tab, setTab] = useState("abstraction");
  const tabs = [
    { key: "abstraction", label: "Abstraction" },
    { key: "polymorphism", label: "Polymorphism" },
    { key: "inheritance", label: "Inheritance" },
  ];
  return (
    <div style={{ background: COLORS.slate, borderRadius: 12, border: `1px solid ${COLORS.border}`, overflow: "hidden", marginBottom: 24 }}>
      <div style={{ display: "flex", gap: 0, background: COLORS.navy, overflowX: "auto" }}>
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)} style={{
            padding: "10px 16px", background: tab === t.key ? COLORS.slate : "none",
            border: "none", color: tab === t.key ? COLORS.text : COLORS.muted,
            cursor: "pointer", fontWeight: tab === t.key ? 700 : 400,
            fontSize: 12, whiteSpace: "nowrap", borderBottom: tab === t.key ? `2px solid ${COLORS.checking}` : "2px solid transparent"
          }}>{t.label}</button>
        ))}
      </div>
      <pre style={{
        margin: 0, padding: 20, color: "#7DD3FC", fontSize: 12,
        lineHeight: 1.7, overflowX: "auto", maxHeight: 320,
        fontFamily: "'Fira Code', 'Courier New', monospace"
      }}>{codeSnippets[tab]}</pre>
    </div>
  );
}

// ============================================================
// DASHBOARD
// ============================================================
function Dashboard({ account, onLogout, refresh }) {
  const [tab, setTab] = useState("overview");
  const [amount, setAmount] = useState("");
  const [oldPin, setOldPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [msg, setMsg] = useState(null);
  const [, forceUpdate] = useState(0);
  const rerender = () => { forceUpdate(n => n + 1); refresh(); };

  const act = (fn) => {
    setMsg(null);
    try {
      const result = fn();
      setMsg({ type: "success", text: result });
      setAmount("");
      rerender();
    } catch (e) {
      setMsg({ type: "error", text: e.message });
    }
  };

  const accentColor = account.getAccountType() === "SavingsAccount" ? COLORS.savings : COLORS.checking;
  const interest = account.calculateInterest();

  return (
    <div style={{ minHeight: "100vh", background: COLORS.navy, fontFamily: "'Inter', system-ui, sans-serif", padding: "24px 16px" }}>
      <div style={{ maxWidth: 720, margin: "0 auto" }}>

        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ color: COLORS.muted, fontSize: 12, marginBottom: 2 }}>Logged in as</div>
            <div style={{ color: COLORS.text, fontWeight: 800, fontSize: 18 }}>{account.owner}</div>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <Tag type={account.getAccountType()} />
            <Btn variant="outline" onClick={onLogout} style={{ padding: "6px 14px", fontSize: 12 }}>Sign Out</Btn>
          </div>
        </div>

        {/* Balance Card */}
        <div style={{ background: `linear-gradient(135deg, ${accentColor}22, ${COLORS.card})`, border: `1px solid ${accentColor}44`, borderRadius: 16, padding: 28, marginBottom: 20, position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", right: -20, top: -20, fontSize: 80, opacity: 0.05, fontWeight: 900 }}>
            {account.getAccountType() === "SavingsAccount" ? "SAVINGS" : "CHECKING"}
          </div>
          <div style={{ color: COLORS.muted, fontSize: 12, fontWeight: 600, letterSpacing: 1, textTransform: "uppercase" }}>Current Balance</div>
          <div style={{ color: COLORS.text, fontSize: 42, fontWeight: 900, margin: "8px 0 4px" }}>{fmt(account.balance)}</div>
          <div style={{ color: accentColor, fontSize: 13 }}>
            {account.getAccountType() === "SavingsAccount"
              ? `${(account.interestRate * 100).toFixed(0)}% APR - Min balance $${account.minBalance}`
              : `${(account.interestRate * 100).toFixed(0)}% APR - Overdraft up to $${account.overdraftLimit}`}
          </div>
          <div style={{ marginTop: 12, background: "#00000033", borderRadius: 8, padding: "10px 14px", display: "inline-block" }}>
            <span style={{ color: COLORS.muted, fontSize: 12 }}>Pending interest  </span>
            <span style={{ color: interest >= 0 ? COLORS.savings : COLORS.danger, fontWeight: 700, fontSize: 14 }}>{fmt(interest)}</span>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", gap: 6, marginBottom: 20, background: COLORS.slate, borderRadius: 10, padding: 6 }}>
          {["overview", "transact", "interest", "code"].map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              flex: 1, padding: "8px 0", background: tab === t ? COLORS.card : "none",
              border: "none", borderRadius: 7, color: tab === t ? COLORS.text : COLORS.muted,
              cursor: "pointer", fontWeight: tab === t ? 700 : 400, fontSize: 12, textTransform: "capitalize"
            }}>{t === "transact" ? "Transact" : t === "interest" ? "Interest" : t === "code" ? "OOP Code" : "Overview"}</button>
          ))}
        </div>

        {msg && <Alert msg={msg.text} type={msg.type} onClose={() => setMsg(null)} />}

        {/* OVERVIEW */}
        {tab === "overview" && (
          <div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
              {[
                { label: "Account #", value: account.accountNumber },
                { label: "Account Type", value: account.getAccountType().replace("Account", "") },
                { label: "Interest Rate", value: `${(account.interestRate * 100).toFixed(0)}%` },
                { label: "Transactions", value: account.transactions.length },
              ].map(({ label, value }) => (
                <div key={label} style={{ background: COLORS.card, borderRadius: 10, padding: 16, border: `1px solid ${COLORS.border}` }}>
                  <div style={{ color: COLORS.muted, fontSize: 11, fontWeight: 600, marginBottom: 4 }}>{label}</div>
                  <div style={{ color: COLORS.text, fontWeight: 700, fontSize: 16 }}>{value}</div>
                </div>
              ))}
            </div>
            <div style={{ background: COLORS.card, borderRadius: 12, border: `1px solid ${COLORS.border}`, overflow: "hidden" }}>
              <div style={{ padding: "14px 18px", borderBottom: `1px solid ${COLORS.border}`, color: COLORS.text, fontWeight: 700, fontSize: 14 }}>Recent Transactions</div>
              {account.transactions.slice(0, 8).map((t, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 18px", borderBottom: i < 7 ? `1px solid ${COLORS.border}22` : "none" }}>
                  <div>
                    <div style={{ color: COLORS.text, fontSize: 13, fontWeight: 600 }}>{t.type}</div>
                    <div style={{ color: COLORS.muted, fontSize: 11 }}>{t.date}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ color: t.amount >= 0 ? COLORS.savings : COLORS.danger, fontWeight: 700, fontSize: 14 }}>{t.amount >= 0 ? "+" : ""}{fmt(t.amount)}</div>
                    <div style={{ color: COLORS.muted, fontSize: 11 }}>Bal: {fmt(t.balance)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TRANSACT */}
        {tab === "transact" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            {[
              { title: "Deposit", action: () => { const a = parseFloat(amount); account.deposit(a); return `Deposited ${fmt(a)} - new balance ${fmt(account.balance)}`; }, btn: "success", btnLabel: "Deposit" },
              { title: "Withdraw", action: () => { const a = parseFloat(amount); account.withdraw(a); return `Withdrew ${fmt(a)} - new balance ${fmt(account.balance)}`; }, btn: "danger", btnLabel: "Withdraw" },
            ].map(({ title, action, btn, btnLabel }) => (
              <div key={title} style={{ background: COLORS.card, borderRadius: 12, padding: 20, border: `1px solid ${COLORS.border}` }}>
                <div style={{ color: COLORS.text, fontWeight: 700, marginBottom: 14 }}>{title}</div>
                <Input label="Amount ($)" type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" />
                <Btn variant={btn} onClick={() => act(action)} style={{ width: "100%" }}>{btnLabel}</Btn>
              </div>
            ))}
            <div style={{ background: COLORS.card, borderRadius: 12, padding: 20, border: `1px solid ${COLORS.border}`, gridColumn: "1 / -1" }}>
              <div style={{ color: COLORS.text, fontWeight: 700, marginBottom: 14 }}>Change PIN <span style={{ color: COLORS.muted, fontSize: 12, fontWeight: 400 }}>(Abstraction Demo)</span></div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <Input label="Current PIN" type="password" value={oldPin} onChange={e => setOldPin(e.target.value)} maxLength={4} />
                <Input label="New PIN (4 digits)" type="password" value={newPin} onChange={e => setNewPin(e.target.value)} maxLength={4} />
              </div>
              <Btn variant="gold" onClick={() => act(() => { account.changePin(oldPin, newPin); setOldPin(""); setNewPin(""); return "PIN changed successfully. Internal #pin field updated - still hidden!"; })} style={{ width: "100%" }}>Change PIN</Btn>
            </div>
          </div>
        )}

        {/* INTEREST */}
        {tab === "interest" && (
          <div>
            <div style={{ background: COLORS.card, borderRadius: 12, padding: 24, border: `1px solid ${COLORS.border}`, marginBottom: 16 }}>
              <div style={{ color: COLORS.text, fontWeight: 800, fontSize: 16, marginBottom: 8 }}>
                Polymorphism: <code style={{ color: accentColor, fontSize: 14 }}>calculateInterest()</code>
              </div>
              <div style={{ color: COLORS.muted, fontSize: 13, lineHeight: 1.7, marginBottom: 16 }}>
                Both <b style={{ color: COLORS.savings }}>SavingsAccount</b> and <b style={{ color: COLORS.checking }}>CheckingAccount</b> inherit from <b>BankAccount</b>, but each overrides <code>calculateInterest()</code> with its own logic. The base class calls <code>this.calculateInterest()</code> dynamically - dispatching to whichever subclass is active.
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
                <div style={{ background: "#10B98111", border: `1px solid ${COLORS.savings}44`, borderRadius: 10, padding: 14 }}>
                  <div style={{ color: COLORS.savings, fontWeight: 700, fontSize: 13, marginBottom: 8 }}>SavingsAccount</div>
                  <div style={{ color: COLORS.muted, fontSize: 12 }}>Rate: 5% per period</div>
                  <div style={{ color: COLORS.muted, fontSize: 12 }}>Requires min $500 balance</div>
                  <div style={{ color: COLORS.text, fontWeight: 700, marginTop: 8 }}>= balance x 0.05</div>
                </div>
                <div style={{ background: "#6366F111", border: `1px solid ${COLORS.checking}44`, borderRadius: 10, padding: 14 }}>
                  <div style={{ color: COLORS.checking, fontWeight: 700, fontSize: 13, marginBottom: 8 }}>CheckingAccount</div>
                  <div style={{ color: COLORS.muted, fontSize: 12 }}>Rate: 1% per period</div>
                  <div style={{ color: COLORS.muted, fontSize: 12 }}>Minus $5 maintenance fee</div>
                  <div style={{ color: COLORS.text, fontWeight: 700, marginTop: 8 }}>= balance x 0.01 - $5</div>
                </div>
              </div>
              <div style={{ background: "#0F172A", borderRadius: 8, padding: 14, marginBottom: 16 }}>
                <span style={{ color: COLORS.muted, fontSize: 13 }}>Your pending interest ({account.getAccountType()}): </span>
                <span style={{ color: interest >= 0 ? COLORS.savings : COLORS.danger, fontWeight: 900, fontSize: 20 }}>{fmt(interest)}</span>
              </div>
              <Btn variant="success" style={{ width: "100%" }} onClick={() => act(() => { const i = account.applyInterest(); return `Interest of ${fmt(i)} applied! New balance: ${fmt(account.balance)}`; })}>
                Apply Interest to Account
              </Btn>
            </div>
          </div>
        )}

        {/* OOP CODE */}
        {tab === "code" && (
          <div>
            <div style={{ color: COLORS.text, fontWeight: 700, marginBottom: 12 }}>OOP Concepts Used in This Project</div>
            <CodeViewer />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {[
                { title: "Abstraction", desc: "PIN stored in #pin private field. verifyPin() exposes only what's needed." },
                { title: "Polymorphism", desc: "calculateInterest() overridden in each subclass with different logic." },
                { title: "Inheritance", desc: "Savings & Checking share deposit/withdraw/log from BankAccount." },
                { title: "Encapsulation", desc: "_balance is protected; all mutations go through class methods." },
              ].map(({ title, desc }) => (
                <div key={title} style={{ background: COLORS.card, borderRadius: 10, padding: 14, border: `1px solid ${COLORS.border}` }}>
                  <div style={{ color: COLORS.text, fontWeight: 700, fontSize: 13, marginBottom: 4 }}>{title}</div>
                  <div style={{ color: COLORS.muted, fontSize: 12, lineHeight: 1.6 }}>{desc}</div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

// ============================================================
// ROOT APP
// ============================================================
export default function App() {
  const [accounts] = useState(demoAccounts);
  const [active, setActive] = useState(null);
  const [tick, setTick] = useState(0);

  if (!active) return <LoginPanel accounts={accounts} onLogin={setActive} />;
  return <Dashboard account={active} onLogout={() => setActive(null)} refresh={() => setTick(t => t + 1)} />;
}