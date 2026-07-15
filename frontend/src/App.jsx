import { useState, useEffect, useRef } from 'react';
import axios from 'axios';

export default function App() {
    const [screen, setScreen] = useState('login'); 
    const [user, setUser] = useState(null);
    const [card, setCard] = useState(null);
    const [amt, setAmt] = useState(0);
    const [form, setForm] = useState({});
    const lock = useRef(false);

    // 1. Check for session and Paystack reference on Page Load
    useEffect(() => {
        // A. Check if user is already logged in (saved in browser memory)
        const savedSession = localStorage.getItem('tbs_session');
        if (savedSession) {
            const data = JSON.parse(savedSession);
            setUser(data.user);
            setCard(data.card);
            setScreen('landing');
            
            // If we are logged in, let's fetch the latest balance from the DB 
            // just in case it changed while we were away
            fetchLatestBalance(data.card.card_number);
        }

        // B. Check if we just returned from Paystack
        const ref = new URLSearchParams(window.location.search).get('reference');
        if (ref && !lock.current) {
            lock.current = true;
            axios.get(`http://localhost:5000/api/verify/${ref}`).then(() => {
                alert("Top up successful!");
                // Clear the URL reference so it doesn't verify again
                window.history.replaceState({}, document.title, "/");
                // Refresh data to show new balance
                const session = JSON.parse(localStorage.getItem('tbs_session'));
                if (session) fetchLatestBalance(session.card.card_number);
            });
        }
    }, []);

    // Function to get the most recent balance from Aiven
    const fetchLatestBalance = async (cardNumber) => {
        try {
            const res = await axios.get(`http://localhost:5000/api/balance/${cardNumber}`);
            setCard(prev => ({ ...prev, balance: res.data.balance }));
        } catch (err) { console.error("Balance fetch failed"); }
    };

    const login = async () => {
        try {
            const res = await axios.post('http://localhost:5000/api/login', form);
            // 2. Save session to localStorage
            localStorage.setItem('tbs_session', JSON.stringify(res.data));
            setUser(res.data.user); 
            setCard(res.data.card); 
            setScreen('landing');
        } catch { alert("Invalid login"); }
    };

    const logout = () => {
        localStorage.removeItem('tbs_session');
        window.location.href = "/";
    };

    const register = async () => {
        await axios.post('http://localhost:5000/api/register', form);
        alert("Registered! Please login."); 
        setScreen('login');
    };

    const pay = async () => {
        const res = await axios.post('http://localhost:5000/api/pay', { 
            email: user.email, 
            amount: amt, 
            cardNumber: card.card_number 
        });
        window.location.href = res.data.authorization_url;
    };

    if (screen === 'login') return (
        <div>
            <h2>Login</h2>
            <input placeholder="Email" onChange={e => setForm({...form, email: e.target.value})} /><br/>
            <input type="password" placeholder="Password" onChange={e => setForm({...form, password: e.target.value})} /><br/>
            <button onClick={login}>Login</button>
            <button onClick={() => setScreen('register')}>Go to Register</button>
        </div>
    );

    if (screen === 'register') return (
        <div>
            <h2>Register</h2>
            <input placeholder="Gov ID" onChange={e => setForm({...form, gov_id: e.target.value})} /><br/>
            <input placeholder="First Name" onChange={e => setForm({...form, first_name: e.target.value})} /><br/>
            <input placeholder="Last Name" onChange={e => setForm({...form, last_name: e.target.value})} /><br/>
            <input placeholder="Email" onChange={e => setForm({...form, email: e.target.value})} /><br/>
            <input placeholder="Password" type="password" onChange={e => setForm({...form, password: e.target.value})} /><br/>
            <input placeholder="Bus Card Number" onChange={e => setForm({...form, card_number: e.target.value})} /><br/>
            <button onClick={register}>Register</button>
            <button onClick={() => setScreen('login')}>Back to Login</button>
        </div>
    );

    if (screen === 'landing') return (
        <div>
            <h2>Welcome, {user.first_name} {user.last_name}</h2>
            <p>Bus Card Number: {card.card_number}</p>
            <p style={{fontSize: '24px', fontWeight: 'bold'}}>Current Balance: R {card.balance}</p>
            <hr/>
            <input type="number" placeholder="Amount" onChange={e => setAmt(e.target.value)} />
            <button onClick={pay}>Top Up Now</button>
            <button onClick={logout}>Logout</button>
        </div>
    );
}