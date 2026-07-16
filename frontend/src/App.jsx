import { useState, useEffect, useRef } from 'react';
import busPhoto from './assets/bus-top.jpeg';
import tshwaneLogo from './assets/tshwane-logo.jpeg';
import axios from 'axios';
import './App.css';

export default function App() {
    const [screen, setScreen] = useState('login'); 
    const [user, setUser] = useState(null);
    const [card, setCard] = useState(null);
    const [amt, setAmt] = useState(0);
    const [isChangingPassword, setIsChangingPassword] = useState(false);
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmNewPassword, setConfirmNewPassword] = useState('');
    
    const [form, setForm] = useState({
        gov_id: '', first_name: '', last_name: '',
        email: '', phone_number: '', physical_address: '',
        password: '', confirm_password: '', card_number: ''
    });
    
    const lock = useRef(false);

    useEffect(() => {
        const savedSession = localStorage.getItem('tbs_session');
        if (savedSession) {
            const data = JSON.parse(savedSession);
            setUser(data.user);
            setCard(data.card);
            setScreen('landing');
            fetchLatestBalance(data.card.card_number);
        }

        const ref = new URLSearchParams(window.location.search).get('reference');
        if (ref && !lock.current) {
            lock.current = true;
            axios.get(`http://localhost:5000/api/verify/${ref}`).then(() => {
                alert("Top up successful!");
                window.history.replaceState({}, document.title, "/");
                const session = JSON.parse(localStorage.getItem('tbs_session'));
                if (session) fetchLatestBalance(session.card.card_number);
            });
        }
    }, []);

    const fetchLatestBalance = async (cardNumber) => {
        try {
            const res = await axios.get(`http://localhost:5000/api/balance/${cardNumber}`);
            setCard(prev => ({ ...prev, balance: res.data.balance }));
        } catch (err) { console.error("Balance fetch failed"); }
    };

    const login = async () => {
        try {
            const res = await axios.post('http://localhost:5000/api/login', {
                identifier: form.identifier,
                password: form.password
            });
            localStorage.setItem('tbs_session', JSON.stringify(res.data));
            setUser(res.data.user); 
            setCard(res.data.card); 
            setScreen('landing');
        } catch { alert("Invalid Login Details"); }
    };

    const logout = () => {
        localStorage.removeItem('tbs_session');
        window.location.reload();
    };

    const register = async () => {

      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    // 2. Validate Email
        if (!emailPattern.test(form.email)) {
            alert("Please enter a valid email address (e.g. name@gmail.com)");
            return;
        }

        if (form.password !== form.confirm_password) {
            alert("Passwords do not match!");
            return;
        }
        try {
            await axios.post('http://localhost:5000/api/register', form);
            alert("Registered successfully!");
            setScreen('login');
        } catch (err) { alert("Registration failed"); }
    };

    const pay = async () => {
        const res = await axios.post('http://localhost:5000/api/pay', { 
            email: user.email, 
            amount: amt, 
            cardNumber: card.card_number 
        });
        window.location.href = res.data.authorization_url;
    };

    // --- MOVED UP: Change Password Logic ---
    const handleChangePassword = async () => {
    // Basic Validations
    if (!currentPassword || !newPassword || !confirmNewPassword) {
        return alert("Please fill in all fields");
    }
    if (newPassword !== confirmNewPassword) {
        return alert("New passwords do not match");
    }
    if (newPassword.length < 6) {
        return alert("New password must be at least 6 characters");
    }

    try {
        await axios.post('http://localhost:5000/api/change-password', {
            userId: user.id,
            currentPassword: currentPassword,
            newPassword: newPassword
        });
        alert("Password updated successfully!");
        
        // Reset and close
        setIsChangingPassword(false);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmNewPassword('');
    } catch (err) {
        alert(err.response?.data || "Error updating password");
    }
};

    // --- UI SCREENS ---

    if (screen === 'login') return (
        <div>
            <h1>Tshwane Bus Services</h1>
            <h2>Login</h2>
            <input placeholder="ID or Card Number" onChange={e => setForm({...form, identifier: e.target.value})} /><br/>
            <input type="password" placeholder="Password" onChange={e => setForm({...form, password: e.target.value})} /><br/>
            <button onClick={login}>Login</button>
            <button onClick={() => setScreen('register')}>Register New Account</button>
        </div>
    );

    if (screen === 'register') return (
        <div>
            <h2>Create TBS Account</h2>
            <input placeholder="ID Number" onChange={e => setForm({...form, gov_id: e.target.value})} /><br/>
            <input placeholder="First Name" onChange={e => setForm({...form, first_name: e.target.value})} /><br/>
            <input placeholder="Last Name" onChange={e => setForm({...form, last_name: e.target.value})} /><br/>
            <input placeholder="Full Physical Address" onChange={e => setForm({...form, physical_address: e.target.value})} /><br/>
            <input placeholder="Phone" onChange={e => setForm({...form, phone_number: e.target.value})} /><br/>
            <input placeholder="Email" onChange={e => setForm({...form, email: e.target.value})} /><br/>
            <input placeholder="Password" type="password" onChange={e => setForm({...form, password: e.target.value})} /><br/>
            <input placeholder="Confirm Password" type="password" onChange={e => setForm({...form, confirm_password: e.target.value})} /><br/>
            <input placeholder="Bus Card Number" onChange={e => setForm({...form, card_number: e.target.value})} /><br/>
            <button onClick={register}>Register</button>
            <button onClick={() => setScreen('login')}>Back</button>
        </div>
    );

   // ... (Keep your imports and logic at the top the same)

if (screen === 'landing' && user) return (
    <div className="home">
        {/* TOP HEADER: Logo and Bus Photo */}
        <header className="top-header">
            <div className="logo-section">
                <img src={tshwaneLogo} className="tshwane-logo" alt="Logo" />
            </div>
            <img src={busPhoto} className="bus-photo" alt="Bus" />
        </header>

        {/* GREEN HERO: With Jagged/Torn Top Edge */}
        <section className="hero">
            <div className="hero-inner">
                {/* BUS ICON */}
                <svg className="bus-icon-front" viewBox="0 0 24 24" fill="white">
                    <path d="M18 11h-1V8h1v3m-7-3h1v3h-1V8m10 4.5V19c0 .55-.45 1-1 1h-1c-.55 0-1-.45-1-1v-1H7v1c0 .55-.45 1-1 1H5c-.55 0-1-.45-1-1v-6.5C4 8.22 7.22 5 11.17 5H12c4 0 7.5 3.22 7.5 7.5M7.5 15c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5S9.83 13.5 9 13.5s-1.5.67-1.5 1.5m7.5 1.5c.83 0 1.5-.67 1.5-1.5s-.67-1.5-1.5-1.5-1.5.67-1.5 1.5.67 1.5 1.5 1.5M16 8H8v3h8V8z"/>
                </svg>
                
                <h2 className="hero-title">Tshwane</h2>
                <h3 className="hero-subtitle">Bus Service</h3>
                
                <h1 className="greeting">greetings, {user.first_name.toLowerCase()}!</h1>
                <p className="welcome-message">Welcome back! Ready for your next journey?</p>
            </div>

            {/* SKYLINE SILHOUETTE BEHIND GREEN */}
            <svg className="city-skyline hero-skyline" viewBox="0 0 1000 100" preserveAspectRatio="none">
                <path d="M0 100V80h20V60h30v20h20V50h40v50h30V70h20v30h40V40h50v60h20V80h30v20h20V50h40v50h30V70h20v30h40V40h50v60z" />
            </svg>
        </section>

        {/* BALANCE CARD & BUTTONS */}
        <div className="content">
            <div className="balance-card">
                <p className="balance-label">Available balance</p>
                <h2 className="balance-amount">R {card.balance}</h2>
                <hr />
                <p className="last-updated">Last updated: Today</p>
            </div>

            <div className="button-group">
                <input type="number" placeholder="Enter Amount" className="tbs-input" onChange={e => setAmt(e.target.value)} />
                <button className="btn btn-load" onClick={pay}>Load Funds</button>
                <button className="btn btn-logout" onClick={logout}>Logout</button>
            </div>
        </div>
    </div>
);
}