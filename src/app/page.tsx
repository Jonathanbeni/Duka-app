"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";

type Product = {
  id: string;
  name: string;
  unit: string;
  prix_vente: number;
  prix_achat: number;
  stock: number;
  icon_key: string | null;
};

type Vendeur = {
  id: string;
  name: string;
};
type Client = {
  id: string;
  name: string;
};
type ClientDebt = {
  id: string;
  name: string;
  totalCredit: number;
  totalPaid: number;
  balance: number;
};
type PeriodStats = {
  revenue: number;
  profit: number;
  expensesTotal: number;
  netProfit: number;
  count: number;
  byProduct: { name: string; unit: string; qty: number; total: number }[];
};
type StockCount = {
  id: string;
  product_name: string;
  ecart: number;
  ecart_valeur: number;
  count_date: string;
};
type Expense = {
  id: string;
  category: string;
  description: string | null;
  amount: number;
  expense_date: string;
};

export default function Home() {
  const [activeTab, setActiveTab] = useState<"vente" | "stock" | "credit" | "produits" | "rapports" | "depenses">("vente");

  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  const [vendeurs, setVendeurs] = useState<Vendeur[]>([]);
  const [currentVendeur, setCurrentVendeur] = useState<string>("");
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [saleQty, setSaleQty] = useState<number>(1);
  const [paymentMode, setPaymentMode] = useState<"cash" | "credit">("cash");
  const [clientName, setClientName] = useState<string>("");
  const [savingSale, setSavingSale] = useState(false);
  const [saleMessage, setSaleMessage] = useState<string>("");
  const [restockProductId, setRestockProductId] = useState<string>("");
  const [restockQty, setRestockQty] = useState<number>(0);
  const [restockCost, setRestockCost] = useState<string>("");
  const [restockSaving, setRestockSaving] = useState(false);
  const [restockMessage, setRestockMessage] = useState<string>("");
  const [reportPeriod, setReportPeriod] = useState<"jour" | "semaine" | "mois">("jour");
  const [reportStats, setReportStats] = useState<PeriodStats | null>(null);
  const [loadingReport, setLoadingReport] = useState(true);
  const [countProductId, setCountProductId] = useState<string>("");
  const [countedStock, setCountedStock] = useState<number>(0);
  const [countSaving, setCountSaving] = useState(false);
  const [countMessage, setCountMessage] = useState<string>("");
  const [countHistory, setCountHistory] = useState<StockCount[]>([]);
  const [newProdName, setNewProdName] = useState<string>("");
  const [newProdUnit, setNewProdUnit] = useState<string>("pièce");
  const [newProdPrice, setNewProdPrice] = useState<number>(0);
  const [newProdCost, setNewProdCost] = useState<string>("");
  const [addingProduct, setAddingProduct] = useState(false);
  const [addProductMessage, setAddProductMessage] = useState<string>("");
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loadingExpenses, setLoadingExpenses] = useState(true);
  const [newExpenseCategory, setNewExpenseCategory] = useState<string>("Achat courant");
  const [newExpenseDesc, setNewExpenseDesc] = useState<string>("");
  const [newExpenseAmount, setNewExpenseAmount] = useState<number>(0);
  const [addingExpense, setAddingExpense] = useState(false);
  const [addExpenseMessage, setAddExpenseMessage] = useState<string>("");

  const today = new Date().toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  useEffect(() => {
    async function loadProducts() {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("name", { ascending: true });

     if (error) {
        console.error("Erreur chargement produits :", error.message);
      } else {
        setProducts(data as Product[]);
        if (data && data.length > 0) {
          setSelectedProductId(data[0].id);
          setRestockProductId(data[0].id);
          setCountProductId(data[0].id);
        }
      }
      setLoadingProducts(false);
    }
    loadProducts();
  }, []);

  useEffect(() => {
    async function loadVendeurs() {
      const { data, error } = await supabase
        .from("vendeurs")
        .select("*")
        .order("name", { ascending: true });

      if (error) {
        console.error("Erreur chargement vendeurs :", error.message);
      } else if (data && data.length > 0) {
        setVendeurs(data as Vendeur[]);
        setCurrentVendeur(data[0].name);
      }
    }
    loadVendeurs();
  }, []);
  useEffect(() => {
    async function loadCreditData() {
      setLoadingCredit(true);

      const { data: clients } = await supabase.from("clients").select("*");
      const { data: creditSales } = await supabase
        .from("sales")
        .select("client_id, total")
        .eq("payment_mode", "credit");
      const { data: payments } = await supabase.from("payments").select("client_id, amount");

      if (!clients) {
        setLoadingCredit(false);
        return;
      }

      const debts: ClientDebt[] = clients.map((c) => {
        const totalCredit = (creditSales || [])
          .filter((s) => s.client_id === c.id)
          .reduce((sum, s) => sum + Number(s.total), 0);
        const totalPaid = (payments || [])
          .filter((p) => p.client_id === c.id)
          .reduce((sum, p) => sum + Number(p.amount), 0);
        return {
          id: c.id,
          name: c.name,
          totalCredit,
          totalPaid,
          balance: totalCredit - totalPaid,
        };
      });

      debts.sort((a, b) => b.balance - a.balance);
      setClientDebts(debts);
      if (debts.length > 0) setRepayClientId(debts[0].id);
      setLoadingCredit(false);
    }
    loadCreditData();
  }, [activeTab]);
  useEffect(() => {
    async function loadReport() {
      if (activeTab !== "rapports") return;
      setLoadingReport(true);

      const now = new Date();
      let sinceDate: Date;
      if (reportPeriod === "jour") {
        sinceDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      } else if (reportPeriod === "semaine") {
        sinceDate = new Date(now);
        sinceDate.setDate(now.getDate() - 6);
      } else {
        sinceDate = new Date(now);
        sinceDate.setDate(now.getDate() - 29);
      }
      const sinceStr = sinceDate.toISOString().slice(0, 10);

      const { data: periodSales, error } = await supabase
        .from("sales")
        .select("product_name, unit, qty, total, prix_achat, sale_date")
        .gte("sale_date", sinceStr);

      const { data: periodExpenses } = await supabase
        .from("expenses")
        .select("amount, expense_date")
        .gte("expense_date", sinceStr);

      if (error || !periodSales) {
        setLoadingReport(false);
        return;
      }

      let revenue = 0;
      let profit = 0;
      const byProductMap: Record<string, { name: string; unit: string; qty: number; total: number }> = {};

      periodSales.forEach((s) => {
        revenue += Number(s.total);
        profit += Number(s.total) - Number(s.prix_achat) * Number(s.qty);
        const key = s.product_name;
        if (!byProductMap[key]) {
          byProductMap[key] = { name: s.product_name, unit: s.unit, qty: 0, total: 0 };
        }
        byProductMap[key].qty += Number(s.qty);
        byProductMap[key].total += Number(s.total);
      });

      const byProduct = Object.values(byProductMap).sort((a, b) => b.total - a.total);

      const expensesTotal = (periodExpenses || []).reduce((sum, e) => sum + Number(e.amount), 0);
      const netProfit = profit - expensesTotal;

      setReportStats({ revenue, profit, expensesTotal, netProfit, count: periodSales.length, byProduct });
      setLoadingReport(false);}
    loadReport();
  }, 
  [activeTab, reportPeriod]);
  useEffect(() => {
    async function loadCountHistory() {
      if (activeTab !== "stock") return;
      const { data, error } = await supabase
        .from("stock_counts")
        .select("id, product_id, ecart, ecart_valeur, count_date")
        .order("created_at", { ascending: false })
        .limit(10);
      if (!error && data) {
        setCountHistory(
          data.map((d) => ({
            id: d.id,
            product_name: products.find((p) => p.id === d.product_id)?.name || "Produit",
            ecart: Number(d.ecart),
            ecart_valeur: Number(d.ecart_valeur),
            count_date: d.count_date,
          }))
        );
      }
    }
    loadCountHistory();
  }, [activeTab, products]);
  useEffect(() => {
    async function loadExpenses() {
      if (activeTab !== "depenses") return;
      setLoadingExpenses(true);
      const { data, error } = await supabase
        .from("expenses")
        .select("*")
        .order("expense_date", { ascending: false })
        .limit(30);
      if (!error && data) {
        setExpenses(data as Expense[]);
      }
      setLoadingExpenses(false);
    }
    loadExpenses();
  }, [activeTab]);

  async function handleAddExpense() {
    if (newExpenseAmount <= 0) {
      setAddExpenseMessage("Entrez un montant");
      return;
    }

    setAddingExpense(true);
    setAddExpenseMessage("");

    const { data, error } = await supabase
      .from("expenses")
      .insert({
        category: newExpenseCategory,
        description: newExpenseDesc.trim() || null,
        amount: newExpenseAmount,
      })
      .select()
      .single();

    if (error || !data) {
      setAddExpenseMessage("Erreur lors de l'enregistrement");
      setAddingExpense(false);
      return;
    }

    setExpenses((prev) => [data as Expense, ...prev]);
    setNewExpenseDesc("");
    setNewExpenseAmount(0);
    setAddingExpense(false);
    setAddExpenseMessage("✓ Dépense enregistrée");
    setTimeout(() => setAddExpenseMessage(""), 2500);
  }

  async function handleDeleteExpense(id: string) {
    if (!confirm("Supprimer cette dépense ?")) return;
    const { error } = await supabase.from("expenses").delete().eq("id", id);
    if (!error) {
      setExpenses((prev) => prev.filter((e) => e.id !== id));
    }
  }

  function iconFor(iconKey: string | null) {
    switch (iconKey) {
      case "kivuguto":
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="#1F4B3F" strokeWidth={2}>
            <path d="M8 2h8l1 5-2 2v9a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2v-9L7 7Z" />
          </svg>
        );
      case "lait":
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="#1F4B3F" strokeWidth={2}>
            <path d="M9 2h6v4l2 3v11a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V9l2-3Z" />
            <path d="M7 13h10" />
          </svg>
        );
      case "beignet":
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="#96751A" strokeWidth={2}>
            <circle cx="12" cy="12" r="8" />
            <circle cx="12" cy="12" r="2.4" />
          </svg>
        );
      case "cake":
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="#96751A" strokeWidth={2}>
            <path d="M4 20 12 5l8 15Z" />
            <path d="M8 14h8" />
          </svg>
        );
      case "jus":
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="#1F4B3F" strokeWidth={2}>
            <path d="M6 8 8 3h8l2 5v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2Z" />
            <path d="M6 8h12" />
          </svg>
        );
      case "eau":
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="#1F4B3F" strokeWidth={2}>
            <path d="M12 2s7 8 7 13a7 7 0 0 1-14 0c0-5 7-13 7-13Z" />
          </svg>
        );
      default:
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="#1F4B3F" strokeWidth={2}>
            <rect x="3" y="7" width="18" height="13" rx="2" />
            <path d="M3 11h18M9 7V4h6v3" />
          </svg>
        );
    }
  }
  const selectedProduct = products.find((p) => p.id === selectedProductId) || null;

  async function handleRecordSale() {
    if (!selectedProduct) {
      setSaleMessage("Choisissez un produit");
      return;
    }
    if (saleQty <= 0) {
      setSaleMessage("Quantité invalide");
      return;
    }
    if (paymentMode === "credit" && clientName.trim() === "") {
      setSaleMessage("Entrez le nom du client pour une vente à crédit");
      return;
    }

    setSavingSale(true);
    setSaleMessage("");

    let clientId: string | null = null;

    if (paymentMode === "credit") {
      const { data: existingClient } = await supabase
        .from("clients")
        .select("id")
        .eq("name", clientName.trim())
        .maybeSingle();

      if (existingClient) {
        clientId = existingClient.id;
      } else {
        const { data: newClient, error: clientError } = await supabase
          .from("clients")
          .insert({ name: clientName.trim() })
          .select("id")
          .single();

        if (clientError) {
          setSaleMessage("Erreur : impossible de créer le client");
          setSavingSale(false);
          return;
        }
        clientId = newClient.id;
      }
    }

    const total = selectedProduct.prix_vente * saleQty;

    const { error: saleError } = await supabase.from("sales").insert({
      product_id: selectedProduct.id,
      product_name: selectedProduct.name,
      unit: selectedProduct.unit,
      qty: saleQty,
      prix_vente: selectedProduct.prix_vente,
      prix_achat: selectedProduct.prix_achat,
      total: total,
      vendeur: currentVendeur,
      payment_mode: paymentMode,
      client_id: clientId,
    });

    if (saleError) {
      setSaleMessage("Erreur lors de l'enregistrement");
      setSavingSale(false);
      return;
    }

    const newStock = Math.max(0, selectedProduct.stock - saleQty);
    await supabase.from("products").update({ stock: newStock }).eq("id", selectedProduct.id);

    setProducts((prev) =>
      prev.map((p) => (p.id === selectedProduct.id ? { ...p, stock: newStock } : p))
    );

    setSaleQty(1);
    setClientName("");
    setPaymentMode("cash");
    setSavingSale(false);
    setSaleMessage("✓ Vente enregistrée");
    setTimeout(() => setSaleMessage(""), 2500);
  }
  async function handleRestock() {
    const product = products.find((p) => p.id === restockProductId);
    if (!product) {
      setRestockMessage("Choisissez un produit");
      return;
    }
    if (restockQty <= 0) {
      setRestockMessage("Entrez une quantité");
      return;
    }

    setRestockSaving(true);
    setRestockMessage("");

    const newStock = product.stock + restockQty;
    const updates: { stock: number; prix_achat?: number } = { stock: newStock };

    const parsedCost = parseFloat(restockCost);
    if (restockCost.trim() !== "" && !isNaN(parsedCost)) {
      updates.prix_achat = parsedCost;
    }

    const { error } = await supabase.from("products").update(updates).eq("id", product.id);

    if (error) {
      setRestockMessage("Erreur lors de la mise à jour");
      setRestockSaving(false);
      return;
    }

    setProducts((prev) =>
      prev.map((p) =>
        p.id === product.id
          ? { ...p, stock: newStock, prix_achat: updates.prix_achat ?? p.prix_achat }
          : p
      )
    );

    setRestockQty(0);
    setRestockCost("");
    setRestockSaving(false);
    setRestockMessage(`✓ Stock mis à jour : ${product.name}`);
    setTimeout(() => setRestockMessage(""), 2500);
  }
  async function handleRepayment() {
    if (!repayClientId) {
      setRepayMessage("Choisissez un client");
      return;
    }
    if (repayAmount <= 0) {
      setRepayMessage("Entrez un montant");
      return;
    }

    setRepaySaving(true);
    setRepayMessage("");

    const { error } = await supabase.from("payments").insert({
      client_id: repayClientId,
      amount: repayAmount,
    });

    if (error) {
      setRepayMessage("Erreur lors de l'enregistrement");
      setRepaySaving(false);
      return;
    }

    setClientDebts((prev) =>
      prev
        .map((c) =>
          c.id === repayClientId
            ? { ...c, totalPaid: c.totalPaid + repayAmount, balance: c.balance - repayAmount }
            : c
        )
        .sort((a, b) => b.balance - a.balance)
    );

    setRepayAmount(0);
    setRepaySaving(false);
    setRepayMessage("✓ Remboursement enregistré");
    setTimeout(() => setRepayMessage(""), 2500);
  }
  const selectedCountProduct = products.find((p) => p.id === countProductId) || null;

  async function handleStockCount() {
    const product = selectedCountProduct;
    if (!product) {
      setCountMessage("Choisissez un produit");
      return;
    }

    setCountSaving(true);
    setCountMessage("");

    const theoretical = product.stock;
    const ecart = countedStock - theoretical;
    const ecartValeur = ecart * (product.prix_achat || 0);

    const { error } = await supabase.from("stock_counts").insert({
      product_id: product.id,
      theoretical_stock: theoretical,
      counted_stock: countedStock,
      ecart: ecart,
      ecart_valeur: ecartValeur,
    });

    if (error) {
      setCountMessage("Erreur lors de l'enregistrement");
      setCountSaving(false);
      return;
    }

    await supabase.from("products").update({ stock: countedStock }).eq("id", product.id);
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, stock: countedStock } : p))
    );

    setCountHistory((prev) =>
      [
        {
          id: crypto.randomUUID(),
          product_name: product.name,
          ecart,
          ecart_valeur: ecartValeur,
          count_date: new Date().toISOString().slice(0, 10),
        },
        ...prev,
      ].slice(0, 10)
    );

    setCountedStock(0);
    setCountSaving(false);

    if (ecart === 0) {
      setCountMessage(`✓ Stock correct : ${product.name}`);
    } else if (ecart < 0) {
      setCountMessage(`⚠ Manque ${Math.abs(ecart)} ${product.unit} — perte estimée ${fmt(Math.abs(ecartValeur))}`);
    } else {
      setCountMessage(`✓ Surplus de ${ecart} ${product.unit}`);
    }
  }
  async function handleAddProduct() {
    if (newProdName.trim() === "") {
      setAddProductMessage("Entrez un nom de produit");
      return;
    }
    if (newProdPrice <= 0) {
      setAddProductMessage("Entrez un prix de vente valide");
      return;
    }

    setAddingProduct(true);
    setAddProductMessage("");

    const parsedCost = parseFloat(newProdCost);

    const { data, error } = await supabase
      .from("products")
      .insert({
        name: newProdName.trim(),
        unit: newProdUnit,
        prix_vente: newProdPrice,
        prix_achat: newProdCost.trim() !== "" && !isNaN(parsedCost) ? parsedCost : 0,
        stock: 0,
      })
      .select()
      .single();

    if (error || !data) {
      setAddProductMessage("Erreur lors de l'ajout");
      setAddingProduct(false);
      return;
    }

    setProducts((prev) => [...prev, data as Product].sort((a, b) => a.name.localeCompare(b.name)));

    setNewProdName("");
    setNewProdPrice(0);
    setNewProdCost("");
    setAddingProduct(false);
    setAddProductMessage("✓ Produit ajouté");
    setTimeout(() => setAddProductMessage(""), 2500);
  }

  async function handleDeleteProduct(id: string, name: string) {
    if (!confirm(`Supprimer "${name}" de la liste des produits ?`)) return;

    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) {
      alert("Impossible de supprimer ce produit (il a peut-être déjà des ventes enregistrées).");
      return;
    }
    setProducts((prev) => prev.filter((p) => p.id !== id));
  }


  const [clientDebts, setClientDebts] = useState<ClientDebt[]>([]);
  const [loadingCredit, setLoadingCredit] = useState(true);
  const [repayClientId, setRepayClientId] = useState<string>("");
  const [repayAmount, setRepayAmount] = useState<number>(0);
  const [repaySaving, setRepaySaving] = useState(false);
  const [repayMessage, setRepayMessage] = useState<string>("");

  function fmt(n: number) {
    return Math.round(n).toLocaleString("fr-FR").replace(/,/g, " ") + " RWF";
  }

  return (
    <>
      <header className="px-6 pt-7 pb-6 bg-gradient-to-br from-primary to-primary-dark text-white rounded-b-[28px] shadow-card relative overflow-hidden">
        <div className="absolute -right-10 -top-12 w-44 h-44 rounded-full bg-white/5" />
        <p className="text-[11.5px] tracking-[0.12em] uppercase text-gold-soft font-semibold mb-1.5">
          Gestion du commerce
        </p>
        <h1 className="font-display font-bold text-[26px] tracking-tight mb-1">
          Duka rya Maman Rosette
        </h1>
        <p className="text-[13px] text-white/70 capitalize">{today}</p>
      </header>

      <main className="px-4 pt-5 pb-2">
        {activeTab === "vente" && (
          <div className="bg-surface rounded-xl2 p-5 shadow-soft">
            <h2 className="font-display font-semibold text-[17px] text-primary-dark border-b-2 border-gold-soft pb-2.5 mb-3">
              Nouvelle vente
            </h2>

            <label className="block text-[13px] font-semibold text-ink-soft mb-2">
              Qui vend aujourd&apos;hui ?
            </label>
            <div className="flex gap-2 flex-wrap mb-4">
              {vendeurs.map((v) => (
                <button
                  key={v.id}
                  onClick={() => setCurrentVendeur(v.name)}
                  className={`px-4 py-2 rounded-full text-[13px] font-semibold border-[1.5px] transition-colors ${
                    currentVendeur === v.name
                      ? "bg-primary border-primary text-white"
                      : "bg-surface border-border text-ink"
                  }`}
                >
                  {v.name}
                </button>
              ))}
            </div>

            <label className="block text-[13px] font-semibold text-ink-soft mb-2">
              Produit
            </label>
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full px-3.5 py-3.5 rounded-xl border-[1.5px] border-border bg-surface text-[16px] mb-4"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            <label className="block text-[13px] font-semibold text-ink-soft mb-2">
              Quantité
            </label>
            <div className="flex items-center gap-2.5 mb-4">
              <button
                onClick={() => setSaleQty((q) => Math.max(1, q - 1))}
                className="w-12 h-12 rounded-xl bg-primary-soft text-primary-dark text-[22px] font-bold"
              >
                −
              </button>
              <input
                type="number"
                value={saleQty}
                onChange={(e) => setSaleQty(parseFloat(e.target.value) || 0)}
                className="flex-1 text-center px-3.5 py-3.5 rounded-xl border-[1.5px] border-border text-[18px] font-bold"
              />
              <button
                onClick={() => setSaleQty((q) => q + 1)}
                className="w-12 h-12 rounded-xl bg-primary-soft text-primary-dark text-[22px] font-bold"
              >
                +
              </button>
            </div>

            <label className="block text-[13px] font-semibold text-ink-soft mb-2">
              Mode de paiement
            </label>
            <div className="flex gap-2 mb-2">
              <button
                onClick={() => setPaymentMode("cash")}
                className={`flex-1 px-4 py-3 rounded-xl text-[13.5px] font-semibold border-[1.5px] transition-colors ${
                  paymentMode === "cash"
                    ? "bg-primary border-primary text-white"
                    : "bg-surface border-border text-ink"
                }`}
              >
                Comptant
              </button>
              <button
                onClick={() => setPaymentMode("credit")}
                className={`flex-1 px-4 py-3 rounded-xl text-[13.5px] font-semibold border-[1.5px] transition-colors ${
                  paymentMode === "credit"
                    ? "bg-gold border-gold text-[#3D2F04]"
                    : "bg-surface border-border text-ink"
                }`}
              >
                À crédit
              </button>
            </div>

            {paymentMode === "credit" && (
              <div className="mb-4">
                <label className="block text-[13px] font-semibold text-ink-soft mb-2">
                  Nom du client
                </label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="ex : Uwase Immaculée"
                  className="w-full px-3.5 py-3.5 rounded-xl border-[1.5px] border-border text-[16px]"
                />
              </div>
            )}

            {selectedProduct && (
              <div className="text-center py-4 rounded-xl bg-primary-soft mb-1">
                <p className="font-display font-bold text-[29px] text-primary-dark">
                  {fmt(selectedProduct.prix_vente * saleQty)}
                </p>
                <p className="text-[12px] text-ink-soft mt-0.5">
                  stock disponible : {selectedProduct.stock} {selectedProduct.unit}
                </p>
              </div>
            )}

            <button
              onClick={handleRecordSale}
              disabled={savingSale}
              className="w-full py-4 rounded-xl bg-primary text-white font-bold text-[15.5px] mt-4 shadow-[0_6px_16px_rgba(31,75,63,0.25)] disabled:opacity-50"
            >
              {savingSale ? "Enregistrement…" : "✓ Enregistrer la vente"}
            </button>

            {saleMessage && (
              <p className="text-center text-[13.5px] font-semibold text-primary-dark mt-3">
                {saleMessage}
              </p>
            )}
          </div>
        )}

        {activeTab === "stock" && (
          <>
            <div className="bg-surface rounded-xl2 p-5 shadow-soft">
              <h2 className="font-display font-semibold text-[17px] text-primary-dark border-b-2 border-gold-soft pb-2.5 mb-3">
                Stock actuel
              </h2>
              {products.map((p) => {
                let pillClass = "bg-primary-soft text-primary-dark";
                if (p.stock <= 0) pillClass = "bg-danger-soft text-danger";
                else if (p.stock < 5) pillClass = "bg-gold-soft text-[#8A6A0F]";
                return (
                  <div
                    key={p.id}
                    className="flex items-center gap-3 py-3 border-b border-border last:border-none"
                  >
                    <div className="w-11 h-11 rounded-[13px] bg-primary-soft flex items-center justify-center shrink-0 [&>svg]:w-5 [&>svg]:h-5">
                      {iconFor(p.icon_key)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-[14.5px]">{p.name}</p>
                      <p className="text-[12.5px] text-ink-soft mt-0.5">
                        {fmt(p.prix_vente)} / {p.unit}
                      </p>
                    </div>
                    <span className={`text-xs font-bold px-3 py-1.5 rounded-full whitespace-nowrap ${pillClass}`}>
                      {p.stock} {p.unit}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="bg-surface rounded-xl2 p-5 shadow-soft">
              <h2 className="font-display font-semibold text-[17px] text-primary-dark border-b-2 border-gold-soft pb-2.5 mb-3">
                Réapprovisionner
              </h2>

              <label className="block text-[13px] font-semibold text-ink-soft mb-2">
                Produit
              </label>
              <select
                value={restockProductId}
                onChange={(e) => setRestockProductId(e.target.value)}
                className="w-full px-3.5 py-3.5 rounded-xl border-[1.5px] border-border bg-surface text-[16px] mb-4"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[13px] font-semibold text-ink-soft mb-2">
                    Quantité ajoutée
                  </label>
                  <input
                    type="number"
                    value={restockQty}
                    onChange={(e) => setRestockQty(parseFloat(e.target.value) || 0)}
                    className="w-full px-3.5 py-3.5 rounded-xl border-[1.5px] border-border text-[16px]"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-semibold text-ink-soft mb-2">
                    Prix d&apos;achat (RWF)
                  </label>
                  <input
                    type="number"
                    value={restockCost}
                    onChange={(e) => setRestockCost(e.target.value)}
                    placeholder="optionnel"
                    className="w-full px-3.5 py-3.5 rounded-xl border-[1.5px] border-border text-[16px]"
                  />
                </div>
              </div>

              <button
                onClick={handleRestock}
                disabled={restockSaving}
                className="w-full py-4 rounded-xl bg-gold text-[#3D2F04] font-bold text-[15.5px] mt-4 shadow-[0_6px_16px_rgba(201,162,39,0.25)] disabled:opacity-50"
              >
                {restockSaving ? "Mise à jour…" : "+ Ajouter au stock"}
              </button>

              {restockMessage && (
                <p className="text-center text-[13.5px] font-semibold text-primary-dark mt-3">
                  {restockMessage}
                </p>
              )}
            </div>
            <div className="bg-surface rounded-xl2 p-5 shadow-soft">
              <h2 className="font-display font-semibold text-[17px] text-primary-dark border-b-2 border-gold-soft pb-2.5 mb-3">
                Contrôle du stock
              </h2>
              <p className="text-[12.5px] text-ink-soft mb-4">
                Comptez ce qu&apos;il reste réellement pour repérer les pertes en RWF.
              </p>

              <label className="block text-[13px] font-semibold text-ink-soft mb-2">
                Produit
              </label>
              <select
                value={countProductId}
                onChange={(e) => setCountProductId(e.target.value)}
                className="w-full px-3.5 py-3.5 rounded-xl border-[1.5px] border-border bg-surface text-[16px] mb-3"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>

              <div className="bg-primary-soft rounded-xl px-4 py-3 mb-4 flex items-center justify-between text-[13px]">
                <span className="text-ink-soft">Stock théorique (système)</span>
                <span className="font-bold text-primary-dark">
                  {selectedCountProduct ? `${selectedCountProduct.stock} ${selectedCountProduct.unit}` : "—"}
                </span>
              </div>

              <label className="block text-[13px] font-semibold text-ink-soft mb-2">
                Stock compté (réellement présent)
              </label>
              <input
                type="number"
                value={countedStock}
                onChange={(e) => setCountedStock(parseFloat(e.target.value) || 0)}
                className="w-full px-3.5 py-3.5 rounded-xl border-[1.5px] border-border text-[16px]"
              />

              <button
                onClick={handleStockCount}
                disabled={countSaving}
                className="w-full py-4 rounded-xl bg-primary text-white font-bold text-[15.5px] mt-4 shadow-[0_6px_16px_rgba(31,75,63,0.25)] disabled:opacity-50"
              >
                {countSaving ? "Vérification…" : "✓ Valider le comptage"}
              </button>

              {countMessage && (
                <p className="text-center text-[13.5px] font-semibold text-primary-dark mt-3">
                  {countMessage}
                </p>
              )}

              {countHistory.length > 0 && (
                <div className="mt-5 pt-4 border-t border-border">
                  <p className="text-[12px] font-semibold text-ink-soft uppercase tracking-wide mb-2">
                    Derniers contrôles
                  </p>
                  {countHistory.map((h) => (
                    <div
                      key={h.id}
                      className="flex items-center justify-between py-2 text-[13px] border-b border-border last:border-none"
                    >
                      <span>{h.product_name}</span>
                      <span
                        className={`font-bold ${
                          h.ecart_valeur < 0
                            ? "text-danger"
                            : h.ecart_valeur > 0
                            ? "text-primary-dark"
                            : "text-ink-soft"
                        }`}
                      >
                        {h.ecart_valeur === 0
                          ? "0 RWF"
                          : h.ecart_valeur < 0
                          ? `− ${fmt(Math.abs(h.ecart_valeur))}`
                          : `+ ${fmt(h.ecart_valeur)}`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === "credit" && (
          <>
            <div className="bg-surface rounded-xl2 p-5 shadow-soft">
              <h2 className="font-display font-semibold text-[17px] text-primary-dark border-b-2 border-gold-soft pb-2.5 mb-3">
                Clients à crédit
              </h2>
              {loadingCredit && <p className="text-ink-soft text-sm">Chargement…</p>}
              {!loadingCredit && clientDebts.filter((c) => c.balance > 0).length === 0 && (
                <p className="text-ink-soft text-sm">Aucun client ne doit d&apos;argent actuellement.</p>
              )}
              {clientDebts
                .filter((c) => c.balance > 0)
                .map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between py-3 border-b border-border last:border-none"
                  >
                    <div>
                      <p className="font-bold text-[14.5px]">{c.name}</p>
                      <p className="text-[12px] text-ink-soft mt-0.5">
                        Pris {fmt(c.totalCredit)} · Remboursé {fmt(c.totalPaid)}
                      </p>
                    </div>
                    <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-danger-soft text-danger whitespace-nowrap">
                      doit {fmt(c.balance)}
                    </span>
                  </div>
                ))}
            </div>

            <div className="bg-surface rounded-xl2 p-5 shadow-soft">
              <h2 className="font-display font-semibold text-[17px] text-primary-dark border-b-2 border-gold-soft pb-2.5 mb-3">
                Enregistrer un remboursement
              </h2>

              <label className="block text-[13px] font-semibold text-ink-soft mb-2">
                Client
              </label>
              <select
                value={repayClientId}
                onChange={(e) => setRepayClientId(e.target.value)}
                className="w-full px-3.5 py-3.5 rounded-xl border-[1.5px] border-border bg-surface text-[16px] mb-4"
              >
                {clientDebts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.balance > 0 ? `(doit ${fmt(c.balance)})` : "(rien à devoir)"}
                  </option>
                ))}
              </select>

              <label className="block text-[13px] font-semibold text-ink-soft mb-2">
                Montant reçu (RWF)
              </label>
              <input
                type="number"
                value={repayAmount}
                onChange={(e) => setRepayAmount(parseFloat(e.target.value) || 0)}
                className="w-full px-3.5 py-3.5 rounded-xl border-[1.5px] border-border text-[16px]"
              />

              <button
                onClick={handleRepayment}
                disabled={repaySaving}
                className="w-full py-4 rounded-xl bg-primary text-white font-bold text-[15.5px] mt-4 shadow-[0_6px_16px_rgba(31,75,63,0.25)] disabled:opacity-50"
              >
                {repaySaving ? "Enregistrement…" : "✓ Enregistrer le remboursement"}
              </button>

              {repayMessage && (
                <p className="text-center text-[13.5px] font-semibold text-primary-dark mt-3">
                  {repayMessage}
                </p>
              )}
            </div>
          </>
        )}  

        {activeTab === "produits" && (
          <>
            <div className="bg-surface rounded-xl2 p-5 shadow-soft">
              <h2 className="font-display font-semibold text-[17px] text-primary-dark border-b-2 border-gold-soft pb-2.5 mb-3">
                Mes produits
              </h2>
              {loadingProducts && (
                <p className="text-ink-soft text-sm">Chargement…</p>
              )}
              {!loadingProducts && products.length === 0 && (
                <p className="text-ink-soft text-sm">Aucun produit trouvé.</p>
              )}
              {products.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-3 py-3 border-b border-border last:border-none"
                >
                  <div className="w-11 h-11 rounded-[13px] bg-primary-soft flex items-center justify-center shrink-0 [&>svg]:w-5 [&>svg]:h-5">
                    {iconFor(p.icon_key)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-[14.5px]">{p.name}</p>
                    <p className="text-[12.5px] text-ink-soft mt-0.5">
                      Vente {fmt(p.prix_vente)} · Achat {p.prix_achat ? fmt(p.prix_achat) : "—"}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDeleteProduct(p.id, p.name)}
                    className="w-9 h-9 rounded-[11px] border-[1.5px] border-border flex items-center justify-center shrink-0"
                    aria-label={`Supprimer ${p.name}`}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="#B23A34" strokeWidth={2} className="w-4 h-4">
                      <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m-9 0 1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>

            <div className="bg-surface rounded-xl2 p-5 shadow-soft">
              <h2 className="font-display font-semibold text-[17px] text-primary-dark border-b-2 border-gold-soft pb-2.5 mb-3">
                Ajouter un produit
              </h2>

              <label className="block text-[13px] font-semibold text-ink-soft mb-2">
                Nom du produit
              </label>
              <input
                type="text"
                value={newProdName}
                onChange={(e) => setNewProdName(e.target.value)}
                placeholder="ex : Yaourt"
                className="w-full px-3.5 py-3.5 rounded-xl border-[1.5px] border-border text-[16px] mb-4"
              />

              <label className="block text-[13px] font-semibold text-ink-soft mb-2">
                Unité de vente
              </label>
              <select
                value={newProdUnit}
                onChange={(e) => setNewProdUnit(e.target.value)}
                className="w-full px-3.5 py-3.5 rounded-xl border-[1.5px] border-border bg-surface text-[16px] mb-4"
              >
                <option value="litre">Litre</option>
                <option value="pièce">Pièce</option>
                <option value="carton">Carton</option>
                <option value="bouteille">Bouteille</option>
                <option value="kg">Kg</option>
              </select>

              <div className="grid grid-cols-2 gap-2.5 mb-4">
                <div>
                  <label className="block text-[13px] font-semibold text-ink-soft mb-2">
                    Prix de vente (RWF)
                  </label>
                  <input
                    type="number"
                    value={newProdPrice}
                    onChange={(e) => setNewProdPrice(parseFloat(e.target.value) || 0)}
                    className="w-full px-3.5 py-3.5 rounded-xl border-[1.5px] border-border text-[16px]"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-semibold text-ink-soft mb-2">
                    Prix d&apos;achat (RWF)
                  </label>
                  <input
                    type="number"
                    value={newProdCost}
                    onChange={(e) => setNewProdCost(e.target.value)}
                    placeholder="optionnel"
                    className="w-full px-3.5 py-3.5 rounded-xl border-[1.5px] border-border text-[16px]"
                  />
                </div>
              </div>

              <button
                onClick={handleAddProduct}
                disabled={addingProduct}
                className="w-full py-4 rounded-xl bg-primary text-white font-bold text-[15.5px] shadow-[0_6px_16px_rgba(31,75,63,0.25)] disabled:opacity-50"
              >
                {addingProduct ? "Ajout…" : "+ Ajouter ce produit"}
              </button>

              {addProductMessage && (
                <p className="text-center text-[13.5px] font-semibold text-primary-dark mt-3">
                  {addProductMessage}
                </p>
              )}
            </div>
          </>
        )}

        {activeTab === "rapports" && (
          <>
            <div className="bg-surface rounded-xl2 p-2 shadow-soft flex gap-1 mb-3.5">
              {(["jour", "semaine", "mois"] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setReportPeriod(p)}
                  className={`flex-1 py-2.5 rounded-lg text-[13px] font-semibold capitalize transition-colors ${
                    reportPeriod === p ? "bg-primary text-white" : "text-ink-soft"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            {loadingReport && (
              <div className="bg-surface rounded-xl2 p-5 shadow-soft">
                <p className="text-ink-soft text-sm">Chargement…</p>
              </div>
            )}

            {!loadingReport && reportStats && (
              <>
                <div className="grid grid-cols-2 gap-3 mb-3">
                  <div className="bg-surface rounded-xl2 p-4 shadow-soft">
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-ink-soft mb-2">
                      Chiffre d&apos;affaires
                    </p>
                    <p className="font-display font-bold text-[22px] text-primary-dark">
                      {fmt(reportStats.revenue)}
                    </p>
                  </div>
                  <div className="bg-surface rounded-xl2 p-4 shadow-soft">
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-ink-soft mb-2">
                      Dépenses
                    </p>
                    <p className="font-display font-bold text-[22px] text-danger">
                      − {fmt(reportStats.expensesTotal)}
                    </p>
                  </div>
                </div>

                <div className="bg-primary rounded-xl2 p-4 shadow-soft mb-3.5">
                  <p className="text-[11px] uppercase tracking-wider font-semibold text-gold-soft mb-2">
                    Bénéfice net (après dépenses)
                  </p>
                  <p className="font-display font-bold text-[26px] text-white">
                    {fmt(reportStats.netProfit)}
                  </p>
                </div>

                <div className="bg-surface rounded-xl2 p-5 shadow-soft">
                  <h2 className="font-display font-semibold text-[17px] text-primary-dark border-b-2 border-gold-soft pb-2.5 mb-3">
                    Ventes par produit
                  </h2>
                  {reportStats.byProduct.length === 0 && (
                    <p className="text-ink-soft text-sm">Aucune vente sur cette période.</p>
                  )}
                  {reportStats.byProduct.map((p) => (
                    <div
                      key={p.name}
                      className="flex items-center justify-between py-2.5 border-b border-border last:border-none text-[13.5px]"
                    >
                      <span>
                        {p.name} — {p.qty} {p.unit}
                      </span>
                      <span className="font-bold text-primary-dark">{fmt(p.total)}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}  
        {activeTab === "depenses" && (
          <>
            <div className="bg-surface rounded-xl2 p-5 shadow-soft">
              <h2 className="font-display font-semibold text-[17px] text-primary-dark border-b-2 border-gold-soft pb-2.5 mb-3">
                Nouvelle dépense
              </h2>

              <label className="block text-[13px] font-semibold text-ink-soft mb-2">
                Catégorie
              </label>
              <div className="flex gap-2 flex-wrap mb-4">
                {["Achat courant", "Réparation / panne", "Salaire employé", "Autre"].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setNewExpenseCategory(cat)}
                    className={`px-3.5 py-2 rounded-full text-[12.5px] font-semibold border-[1.5px] transition-colors ${
                      newExpenseCategory === cat
                        ? "bg-primary border-primary text-white"
                        : "bg-surface border-border text-ink"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <label className="block text-[13px] font-semibold text-ink-soft mb-2">
                Description (optionnel)
              </label>
              <input
                type="text"
                value={newExpenseDesc}
                onChange={(e) => setNewExpenseDesc(e.target.value)}
                placeholder="ex : Réparation du frigo"
                className="w-full px-3.5 py-3.5 rounded-xl border-[1.5px] border-border text-[16px] mb-4"
              />

              <label className="block text-[13px] font-semibold text-ink-soft mb-2">
                Montant (RWF)
              </label>
              <input
                type="number"
                value={newExpenseAmount}
                onChange={(e) => setNewExpenseAmount(parseFloat(e.target.value) || 0)}
                className="w-full px-3.5 py-3.5 rounded-xl border-[1.5px] border-border text-[16px]"
              />

              <button
                onClick={handleAddExpense}
                disabled={addingExpense}
                className="w-full py-4 rounded-xl bg-primary text-white font-bold text-[15.5px] mt-4 shadow-[0_6px_16px_rgba(31,75,63,0.25)] disabled:opacity-50"
              >
                {addingExpense ? "Enregistrement…" : "✓ Enregistrer la dépense"}
              </button>

              {addExpenseMessage && (
                <p className="text-center text-[13.5px] font-semibold text-primary-dark mt-3">
                  {addExpenseMessage}
                </p>
              )}
            </div>

            <div className="bg-surface rounded-xl2 p-5 shadow-soft">
              <h2 className="font-display font-semibold text-[17px] text-primary-dark border-b-2 border-gold-soft pb-2.5 mb-3">
                Dépenses récentes
              </h2>
              {loadingExpenses && <p className="text-ink-soft text-sm">Chargement…</p>}
              {!loadingExpenses && expenses.length === 0 && (
                <p className="text-ink-soft text-sm">Aucune dépense enregistrée.</p>
              )}
              {expenses.map((e) => (
                <div
                  key={e.id}
                  className="flex items-center justify-between py-3 border-b border-border last:border-none"
                >
                  <div>
                    <p className="font-bold text-[14px]">{e.category}</p>
                    <p className="text-[12px] text-ink-soft mt-0.5">
                      {e.description ? `${e.description} · ` : ""}
                      {new Date(e.expense_date).toLocaleDateString("fr-FR")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[13.5px] font-bold text-danger">− {fmt(e.amount)}</span>
                    <button
                      onClick={() => handleDeleteExpense(e.id)}
                      aria-label="Supprimer"
                      className="w-8 h-8 rounded-lg border-[1.5px] border-border flex items-center justify-center shrink-0"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="#B23A34" strokeWidth={2} className="w-3.5 h-3.5">
                        <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m-9 0 1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>

      <nav className="fixed bottom-3.5 left-1/2 -translate-x-1/2 w-[calc(100%-28px)] max-w-[452px] bg-surface rounded-[22px] shadow-[0_12px_30px_rgba(28,35,33,0.14)] flex p-1.5 z-10">
        {[
           { key: "vente", label: "Vente" },
          { key: "stock", label: "Stock" },
          { key: "credit", label: "Crédit" },
          { key: "depenses", label: "Dépenses" },
          { key: "produits", label: "Produits" },
          { key: "rapports", label: "Rapports" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as typeof activeTab)}
            className={`flex-1 flex flex-col items-center gap-1 py-2 rounded-[14px] text-[10px] font-semibold transition-colors ${
              activeTab === tab.key
                ? "text-primary-dark bg-primary-soft"
                : "text-ink-soft"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>
    </>
  );
}