import { GoogleGenAI } from "@google/genai";
import { useEffect, useState } from "react";
import "./styles.css";

export default function App() {
    const [expenses, setExpenses] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("expenses") || "[]");
        } catch {
            return [];
        }
    });
    const [form, setForm] = useState({
        title: "",
        description: "",
        amount: "",
        date: "",
    });
    const [aiInput, setAiInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [aiError, setAiError] = useState("");


    useEffect(() => {
        localStorage.setItem("expenses", JSON.stringify(expenses));
    }, [expenses]);

    function handleSubmit(event) {
        event.preventDefault();
        if (!form.title.trim() || !form.amount) {
            alert("Please fill in both the title and amount fields.");
            return
        };

        setExpenses((current) => [
            {
                title: form.title.trim(),
                description: form.description.trim(),
                amount: form.amount,
                date: form.date,
            },
            ...current,
        ]);
        setForm({ title: "", description: "", amount: "", date: "" });
    }

    async function handleAddAi() {
        const text = aiInput.trim();
        console.log("AI Input:", text);

        if (!text) {
            setAiError("Enter an expense first.");
            return;
        }

        const apiKey = import.meta.env.VITE_GOOGLE_API_KEY;
        if (!apiKey) {
            setAiError("VITE_GOOGLE_API_KEY is missing.");
            return;
        }

        setLoading(true);
        setAiError("");
        try {
            const today = new Date().toISOString().split("T")[0];
            const prompt = `
            Extract one expense from this user input: ${JSON.stringify(text)}
            Return only a JSON object with these fields:
            title (string), description (string), amount (number), date (YYYY-MM-DD).
            Use ${today} when no date is provided.
            `;

            const ai = new GoogleGenAI({ apiKey });
            const response = await ai.models.generateContent({
                model: "gemini-4-hydrogen",
                contents: prompt,
            });
            const result = response.text?.replace(/```(?:json)?|```/g, "").trim();
            if (!result) {
                throw new Error("The AI returned an empty response.");
            }

            const parsed = JSON.parse(result);
            const amount = Number(parsed.amount);
            const title = String(parsed.title || "").trim();
            if (!title || !Number.isFinite(amount) || amount <= 0) {
                throw new Error("The AI response did not contain a valid title and amount.");
            }

            setExpenses((current) => [
                {
                    title,
                    description: String(parsed.description || ""),
                    amount,
                    date: String(parsed.date || today),
                },
                ...current,
            ]);
            setAiInput("");
        } catch (error) {
            console.error("Could not add expense with AI:", error);
            setAiError(error instanceof Error ? error.message : "Could not add the expense.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <>
            <main className="app-shell">
                <h1>AI Expense Tracker</h1>
                <section className="card manual-card" aria-labelledby="manual-title">
                    <h2 id="manual-title">Add Expense Manually</h2>
                    <form onSubmit={handleSubmit}>
                        <input
                            type="text"
                            placeholder="Title"
                            value={form.title}
                            onChange={(event) => setForm({ ...form, title: event.target.value })}
                            required
                        />
                        <input
                            type="text"
                            placeholder="Description"
                            value={form.description}
                            onChange={(event) => setForm({ ...form, description: event.target.value })}
                        />
                        <input
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="Amount"
                            value={form.amount}
                            onChange={(event) => setForm({ ...form, amount: event.target.value })}
                            required
                        />
                        <input
                            type="date"
                            aria-label="Expense date"
                            value={form.date}
                            onChange={(event) => setForm({ ...form, date: event.target.value })}
                        />
                        <button className="primary-button" type="submit">Add Expense</button>
                    </form>
                </section>

                <section className="card ai-card" aria-labelledby="ai-title">
                    <h2 id="ai-title">Add Expense with AI</h2>
                    <input
                        type="text"
                        placeholder={'e.g. "100 rupees bread"'}
                        value={aiInput}
                        onChange={(event) => setAiInput(event.target.value)}
                    />
                    <button className="ai-button" type="button" onClick={handleAddAi} disabled={loading}>
                        {loading ? "Processing..." : "Add Expense with AI"}
                    </button>
                    {aiError && <p className="ai-error" role="alert">{aiError}</p>}
                </section>

                <section className="expense-section" aria-labelledby="expense-title">
                    <h2 id="expense-title">Expense List</h2>
                    <div className="expense-list">
                        {expenses.length === 0 ? (
                            <p className="empty-state">No expenses yet.</p>
                        ) : (
                            expenses.map((expense, index) => (
                                <article className="expense-item" key={`${expense.title}-${index}`}>
                                    <strong>{expense.title}</strong>
                                    <span className="description">
                                        {expense.description || expense.date || "Expense"}
                                    </span>
                                    <span className="date">{ expense.date }</span>
                                    <span className="amount">₹{Number(expense.amount).toFixed(2)}</span>
                                </article>
                            ))
                        )}
                    </div>
                </section>
            </main>


        </>
    );
}