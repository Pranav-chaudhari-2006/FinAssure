import React, { useState, useEffect } from 'react';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import DashboardLayout from '../components/DashboardLayout';
import { Plus, TrendingUp, Calendar as CalendarIcon, Trash2, ArrowLeft } from 'lucide-react';
import { incomeAPI } from '../services/apiServices';
import { toast } from '../hooks/use-toast';
import { Link } from 'react-router-dom';

const Income = () => {
    const [incomes, setIncomes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);

    // Date-wise filtering
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

    const [newIncome, setNewIncome] = useState({
        source: '',
        amount: '',
        date: new Date().toISOString().split('T')[0],
        description: ''
    });

    useEffect(() => {
        fetchIncome();
    }, []);

    const fetchIncome = async () => {
        try {
            setLoading(true);
            const data = await incomeAPI.getIncome();
            setIncomes(data || []);
        } catch (error) {
            console.error("Error fetching income:", error);
            toast({ title: 'Error', description: 'Failed to load income history', variant: 'destructive' });
        } finally {
            setLoading(false);
        }
    };

    const handleAddIncome = async (e) => {
        e.preventDefault();
        if (!newIncome.source || !newIncome.amount) return;

        try {
            await incomeAPI.addIncome({
                source: newIncome.source,
                amount: Number(newIncome.amount),
                date: newIncome.date,
                description: newIncome.description,
                type: 'income' // Explicitly set type
            });

            toast({ title: 'Success', description: 'Income added successfully' });
            setShowModal(false);
            setNewIncome({ source: '', amount: '', date: new Date().toISOString().split('T')[0], description: '' });
            fetchIncome(); // Refresh list
        } catch (error) {
            console.error("Error adding income:", error);
            toast({ title: 'Error', description: 'Failed to add income', variant: 'destructive' });
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this entry?")) return;
        try {
            await incomeAPI.deleteIncome(id);
            setIncomes(prev => prev.filter(i => i.id !== id));
            toast({ title: 'Deleted', description: 'Income entry removed' });
        } catch (error) {
            toast({ title: 'Error', description: 'Failed to delete', variant: 'destructive' });
        }
    };

    // Filter Logic
    const filteredIncomes = incomes.filter(inc => {
        const d = new Date(inc.date);
        return d.getMonth() === selectedMonth && d.getFullYear() === selectedYear;
    });

    const totalIncomeForMonth = filteredIncomes.reduce((sum, inc) => sum + Number(inc.amount), 0);

    const months = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ];

    return (
        <DashboardLayout>
            <div className="p-4 md:p-8 max-w-6xl mx-auto animate-in fade-in duration-500 min-h-screen bg-slate-950">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                    <div>
                        <div className="flex items-center gap-4 mb-2">
                            <Link to="/dashboard" className="p-2 hover:bg-white/5 rounded-full transition-colors">
                                <ArrowLeft size={20} className="text-slate-400" />
                            </Link>
                            <h1 className="text-2xl md:text-3xl font-bold text-white uppercase tracking-tight">Income Manager</h1>
                        </div>
                        <p className="text-slate-500 ml-12 text-sm italic">"Keep track of every secondary and primary revenue stream."</p>
                    </div>
                    <Button onClick={() => setShowModal(true)} className="w-full md:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-6 rounded-xl shadow-lg hover:shadow-emerald-500/20 transition-all flex items-center justify-center gap-2">
                        <Plus size={20} />
                        Add Income
                    </Button>
                </div>

                {/* Stats & Filter Bar */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 mb-8">
                    <Card className="p-4 md:p-6 bg-emerald-500/10 border-emerald-500/20 md:col-span-2 relative overflow-hidden group">
                        <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-emerald-500/5 rounded-full blur-3xl group-hover:bg-emerald-500/10 transition-all"></div>
                        <div className="flex justify-between items-start relative z-10">
                            <div>
                                <h2 className="text-xs md:text-sm font-bold text-emerald-400 uppercase tracking-[0.2em] mb-1">Monthly Yield ({months[selectedMonth]})</h2>
                                <p className="text-3xl md:text-4xl font-black text-white mt-2">₹{totalIncomeForMonth.toLocaleString('en-IN')}</p>
                            </div>
                            <div className="p-3 bg-white/5 rounded-xl border border-white/10">
                                <TrendingUp className="text-emerald-400" size={32} />
                            </div>
                        </div>
                    </Card>

                    <Card className="p-4 md:p-6 flex flex-col justify-center bg-slate-900 border-white/5">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3">Filter Period</label>
                        <div className="flex gap-2">
                            <select
                                value={selectedMonth}
                                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                                className="flex-1 p-2 bg-slate-800 border border-white/10 rounded-lg text-sm text-white outline-none focus:ring-1 focus:ring-emerald-500/50"
                            >
                                {months.map((m, i) => <option key={i} value={i} className="bg-slate-900">{m}</option>)}
                            </select>
                            <select
                                value={selectedYear}
                                onChange={(e) => setSelectedYear(Number(e.target.value))}
                                className="w-24 p-2 bg-slate-800 border border-white/10 rounded-lg text-sm text-white outline-none focus:ring-1 focus:ring-emerald-500/50"
                            >
                                {[2023, 2024, 2025, 2026, 2027].map(y => <option key={y} value={y} className="bg-slate-900">{y}</option>)}
                            </select>
                        </div>
                    </Card>
                </div>

                {/* History List */}
                <Card className="shadow-2xl border-white/5 bg-slate-900 overflow-hidden">
                    <div className="p-4 md:p-6 border-b border-white/5 bg-slate-900/50 flex justify-between items-center">
                        <h3 className="font-bold text-white text-base md:text-lg flex items-center gap-2">
                            <CalendarIcon size={18} className="text-emerald-400" />
                            Transaction Sync
                        </h3>
                        <div className="md:hidden text-[8px] font-black text-slate-600 uppercase">Swipe →</div>
                    </div>

                    <div className="overflow-x-auto custom-scrollbar">
                        <table className="w-full text-left">
                            <thead className="bg-[#020617] border-b border-white/5">
                                <tr>
                                    <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">Date</th>
                                    <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">Source Entity</th>
                                    <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">Description</th>
                                    <th className="px-6 py-4 text-right text-[10px] font-black text-slate-500 uppercase tracking-widest">Amount</th>
                                    <th className="px-6 py-4 text-center text-[10px] font-black text-slate-500 uppercase tracking-widest">Control</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {loading ? (
                                    <tr><td colSpan="5" className="p-12 text-center text-slate-600 text-xs font-bold uppercase tracking-widest animate-pulse">Syncing Records...</td></tr>
                                ) : filteredIncomes.length === 0 ? (
                                    <tr><td colSpan="5" className="p-12 text-center text-slate-600 text-xs font-bold uppercase tracking-widest">No data for selected cycle</td></tr>
                                ) : (
                                    filteredIncomes.map((inc) => (
                                        <tr key={inc.id} className="hover:bg-white/[0.02] transition-colors group">
                                            <td className="px-6 py-4 text-sm font-medium text-slate-400">{new Date(inc.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                                            <td className="px-6 py-4">
                                                <div className="text-sm font-bold text-white">{inc.source || inc.category}</div>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-slate-500 line-clamp-1 h-full mt-4">{inc.description || '-'}</td>
                                            <td className="px-6 py-4 text-right text-sm font-black text-emerald-400">+₹{Number(inc.amount).toLocaleString('en-IN')}</td>
                                            <td className="px-6 py-4 text-center">
                                                <button onClick={() => handleDelete(inc.id)} className="p-2 text-slate-600 hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition-all opacity-0 group-hover:opacity-100">
                                                    <Trash2 size={16} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </Card>

                {/* Add Modal */}
                {showModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in transition-all">
                        <div className="bg-slate-900 border border-white/10 rounded-[2rem] w-full max-w-md shadow-2xl overflow-hidden">
                            <div className="p-8 border-b border-white/5 flex justify-between items-center bg-slate-900/50">
                                <h3 className="text-xl font-bold text-white uppercase tracking-tight">Record Income</h3>
                                <button onClick={() => setShowModal(false)} className="text-slate-500 hover:text-white transition-colors">✕</button>
                            </div>
                            <form onSubmit={handleAddIncome} className="p-8 space-y-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Transfer Date</label>
                                    <input
                                        type="date"
                                        required
                                        className="w-full p-3 bg-slate-800 border border-white/10 rounded-xl text-white outline-none focus:ring-1 focus:ring-emerald-500/50"
                                        value={newIncome.date}
                                        onChange={e => setNewIncome({ ...newIncome, date: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Income Source</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Monthly Salary, Freelance"
                                        required
                                        className="w-full p-3 bg-slate-800 border border-white/10 rounded-xl text-white placeholder:text-slate-600 outline-none focus:ring-1 focus:ring-emerald-500/50"
                                        value={newIncome.source}
                                        onChange={e => setNewIncome({ ...newIncome, source: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Liquidity Amount (₹)</label>
                                    <input
                                        type="number"
                                        placeholder="0.00"
                                        required
                                        className="w-full p-3 bg-slate-800 border border-white/10 rounded-xl text-white placeholder:text-slate-600 outline-none focus:ring-1 focus:ring-emerald-500/50"
                                        value={newIncome.amount}
                                        onChange={e => setNewIncome({ ...newIncome, amount: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Notes / Description</label>
                                    <textarea
                                        placeholder="Reference details..."
                                        className="w-full p-3 bg-slate-800 border border-white/10 rounded-xl text-white placeholder:text-slate-600 outline-none focus:ring-1 focus:ring-emerald-500/50 resize-none h-24"
                                        value={newIncome.description}
                                        onChange={e => setNewIncome({ ...newIncome, description: e.target.value })}
                                    />
                                </div>
                                <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-4 rounded-xl mt-4 uppercase tracking-widest shadow-lg shadow-emerald-500/10">
                                    Finalize Record
                                </Button>
                            </form>
                        </div>
                    </div>
                )}

            </div>
        </DashboardLayout>
    );
};

export default Income;
