import { useState, useEffect, useRef } from 'react';
import axios from 'axios';

export default function App() {
    const [screen, setScreen] = useState('login'); 
    const [user, setUser] = useState(null);
    const [card, setCard] = useState(null);
    const [amt, setAmt] = useState(0);
    
    // Initialize form with all fields from your DB schema
    const [form, setForm] = useState({
        gov_id: '', first_name: '', last_name: '',
        email: '', phone_number: '', street_address: '',
        city: '', postal_code: '', password: '', 
        confirm_password: '', card_number: ''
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
            // Identifier can be ID or Card Number as per your latest backend update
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
        window.location.href = "/";
    };

    const register = async () => {
        // Password Comparison Logic
        if (form.password !== form.confirm_password) {
            alert("Passwords do not match!");
            return;
        }

        try {
            await axios.post('http://localhost:5000/api/register', form);
            alert("Registration Successful! Please login."); 
            setScreen('login');
        } catch (err) { 
            alert("Registration failed: " + (err.response?.data || "Server error")); 
        }
    };

    const pay = async () => {
        const res = await axios.post('http://localhost:5000/api/pay', { 
            email: user.email, 
            amount: amt, 
            cardNumber: card.card_number 
        });
        window.location.href = res.data.authorization_url;
    };

    // --- LOGIN SCREEN ---
    if (screen === 'login') return (
        <div>
            <h1>Tshwane Bus Services</h1>
            <h2>Login</h2>
            <p>Enter ID Number or Bus Card Number:</p>
            <input placeholder="ID or Card Number" onChange={e => setForm({...form, identifier: e.target.value})} /><br/>
            <input type="password" placeholder="Password" onChange={e => setForm({...form, password: e.target.value})} /><br/>
            <button onClick={login}>Login</button>
            <button onClick={() => setScreen('register')}>Register New Account</button>
        </div>
    );

    // --- REGISTER SCREEN (Updated with Address & Password Check) ---
     if (screen === 'register') return (
        <div style={{ padding: '20px', textAlign: 'center' }}>
            <h2>Create TBS Account</h2>
            
            <input placeholder="ID Number (gov_id)" onChange={e => setForm({...form, gov_id: e.target.value})} /><br/>
            <input placeholder="First Name" onChange={e => setForm({...form, first_name: e.target.value})} /><br/>
            <input placeholder="Last Name" onChange={e => setForm({...form, last_name: e.target.value})} /><br/>
            
            {/* Unified Physical Address Field */}
            <input 
                placeholder="Full Physical Address" 
                style={{width: '250px'}}
                onChange={e => setForm({...form, physical_address: e.target.value})} 
            /><br/>

            <input placeholder="Phone Number" onChange={e => setForm({...form, phone_number: e.target.value})} /><br/>
            <input placeholder="Email Address" onChange={e => setForm({...form, email: e.target.value})} /><br/>
            <input placeholder="Password" type="password" onChange={e => setForm({...form, password: e.target.value})} /><br/>
            <input placeholder="Confirm Password" type="password" onChange={e => setForm({...form, confirm_password: e.target.value})} /><br/>
            <input placeholder="Bus Card Number" onChange={e => setForm({...form, card_number: e.target.value})} /><br/>
            
            <button onClick={register}>Register Account</button>
            <button onClick={() => setScreen('login')}>Back to Login</button>
        </div>
    );


    // --- LANDING / DASHBOARD ---
    if (screen === 'landing' && user) return (
        <div>
            <h2>Welcome, {user.first_name} {user.last_name}</h2>
            <p>Bus Card Number: {card.card_number}</p>
            <p style={{fontSize: '24px', fontWeight: 'bold'}}>Current Balance: R {card.balance}</p>
            <hr/>
            <input type="number" placeholder="Enter Amount" onChange={e => setAmt(e.target.value)} />
            <button onClick={pay}>Top Up Now</button>
            <button onClick={logout}>Logout</button>
        </div>
    );
}