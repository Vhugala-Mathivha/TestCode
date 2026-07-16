import { useState, useEffect, useRef } from 'react';
import axios from 'axios';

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

   if (screen === 'landing' && user) return (
    <div>
        <h2>Welcome, {user.first_name} {user.last_name}</h2>
        <p>Bus Card Number: {card.card_number}</p>
        <p>Current Balance: R {card.balance}</p>
        <hr/>
        
        <input type="number" placeholder="Enter Amount" onChange={e => setAmt(e.target.value)} />
        <button onClick={pay}>Top Up Now</button>
        
        <hr/>
        
        {isChangingPassword ? (
            <div>
                <h3>Change Password</h3>
                <input 
                    type="password" 
                    placeholder="Current Password" 
                    onChange={e => setCurrentPassword(e.target.value)} 
                /><br/>
                <input 
                    type="password" 
                    placeholder="New Password" 
                    onChange={e => setNewPassword(e.target.value)} 
                /><br/>
                <input 
                    type="password" 
                    placeholder="Confirm New Password" 
                    onChange={e => setConfirmNewPassword(e.target.value)} 
                /><br/>
                
                <button onClick={handleChangePassword}>Save New Password</button>
                <button onClick={() => setIsChangingPassword(false)}>Cancel</button>
            </div>
        ) : (
            <button onClick={() => setIsChangingPassword(true)}>Change Password</button>
        )}

        <button onClick={logout}>Logout</button>
    </div>
);
}