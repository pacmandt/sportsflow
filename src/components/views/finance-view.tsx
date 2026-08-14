'use client'
import { useEffect, useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  Wallet, Plus, TrendingUp, TrendingDown, DollarSign, ArrowDownCircle,
  ArrowUpCircle, Pencil, Trash2, Download, Users, Building2, Phone, Mail,
  Check, X, Clock,
} from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts'
import { api } from '@/lib/api'
import { useAppStore } from '@/store/app-store'
import { exportToCsv } from '@/lib/csv'
import type { Athlete, FinanceTransaction, FinanceSummary, Membership, Supplier, TransactionType } from '@/types'
import { PageHeader, StatCard, EmptyState, SectionCard } from '@/components/shared/ui-bits'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

const PIE_COLORS = ['#10b981', '#f59e0b', '#ef4444', '#14b8a6', '#84cc16', '#a855f7', '#06b6d4']
const INCOME_CATEGORIES = ['Mensalidade', 'Patrocínio', 'Venda de Ingressos', 'Premiação', 'Doação', 'Outros']
const EXPENSE_CATEGORIES = ['Uniformes', 'Transporte', 'Alimentação', 'Material Esportivo', 'Arbitragem', 'Aluguel', 'Outros']
const SUPPLIER_CATEGORIES = ['Uniformes', 'Transporte', 'Alimentação', 'Material Esportivo', 'Arbitragem', 'Saúde', 'Outros']

const fmtBRL = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

function monthLabel(mk: string) {
  const [y, m] = mk.split('-').map(Number)
  return format(new Date(y, m - 1, 1), 'MMM/yy', { locale: ptBR })
}

const emptyTxForm = {
  type: 'income' as TransactionType,
  category: '',
  description: '',
  amount: '',
  date: format(new Date(), 'yyyy-MM-dd'),
  status: 'paid' as 'paid' | 'pending',
  supplierId: '',
  athleteId: '',
}

const emptySupplierForm = { name: '', category: 'Outros', contact: '', phone: '', email: '', notes: '' }
const emptyMembForm = { athleteId: '', amount: '150', dueDay: '10' }

export function FinanceView() {
  const { user } = useAppStore()
  const canManage = user?.role === 'admin' || user?.role === 'coach'

  const [tab, setTab] = useState('cashflow')
  const [loading, setLoading] = useState(true)

  // cash flow
  const [summary, setSummary] = useState<FinanceSummary | null>(null)
  const [transactions, setTransactions] = useState<FinanceTransaction[]>([])
  const [txFilter, setTxFilter] = useState('all')

  // memberships
  const [memberships, setMemberships] = useState<Membership[]>([])
  const [athletes, setAthletes] = useState<Athlete[]>([])

  // suppliers
  const [suppliers, setSuppliers] = useState<Supplier[]>([])

  // dialogs — transactions
  const [txDialog, setTxDialog] = useState(false)
  const [editingTx, setEditingTx] = useState<FinanceTransaction | null>(null)
  const [txForm, setTxForm] = useState(emptyTxForm)
  const [savingTx, setSavingTx] = useState(false)
  const [deleteTxId, setDeleteTxId] = useState<string | null>(null)

  // dialogs — suppliers
  const [supDialog, setSupDialog] = useState(false)
  const [editingSup, setEditingSup] = useState<Supplier | null>(null)
  const [supForm, setSupForm] = useState(emptySupplierForm)
  const [savingSup, setSavingSup] = useState(false)
  const [deleteSupId, setDeleteSupId] = useState<string | null>(null)

  // dialogs — memberships
  const [membDialog, setMembDialog] = useState(false)
  const [membForm, setMembForm] = useState(emptyMembForm)
  const [savingMemb, setSavingMemb] = useState(false)
  const [deleteMembId, setDeleteMembId] = useState<string | null>(null)

  const loadAll = async () => {
    setLoading(true)
    try {
      const [s, tx, a, m, sup] = await Promise.all([
        api<FinanceSummary>('/api/finance'),
        api<FinanceTransaction[]>('/api/finance/transactions'),
        api<Athlete[]>('/api/athletes'),
        api<Membership[]>('/api/finance/memberships'),
        api<Supplier[]>('/api/finance/suppliers'),
      ])
      setSummary(s)
      setTransactions(tx)
      setAthletes(a)
      setMemberships(m)
      setSuppliers(sup)
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadAll() }, [])

  // ---- transactions ----
  const filteredTx = useMemo(() => {
    if (txFilter === 'all') return transactions
    return transactions.filter((t) => t.type === txFilter)
  }, [transactions, txFilter])

  const openCreateTx = () => {
    setEditingTx(null)
    setTxForm({ ...emptyTxForm, date: format(new Date(), 'yyyy-MM-dd') })
    setTxDialog(true)
  }

  const openEditTx = (t: FinanceTransaction) => {
    setEditingTx(t)
    setTxForm({
      type: t.type,
      category: t.category,
      description: t.description,
      amount: String(t.amount),
      date: format(new Date(t.date), 'yyyy-MM-dd'),
      status: t.status,
      supplierId: t.supplierId || '',
      athleteId: t.athleteId || '',
    })
    setTxDialog(true)
  }

  const saveTx = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingTx(true)
    try {
      const payload = {
        type: txForm.type,
        category: txForm.category || 'Outros',
        description: txForm.description,
        amount: Number(txForm.amount),
        date: txForm.date,
        status: txForm.status,
        supplierId: txForm.supplierId || null,
        athleteId: txForm.athleteId || null,
      }
      if (editingTx) {
        await api(`/api/finance/transactions/${editingTx.id}`, { method: 'PUT', body: JSON.stringify(payload) })
        toast.success('Transação atualizada!')
      } else {
        await api('/api/finance/transactions', { method: 'POST', body: JSON.stringify(payload) })
        toast.success('Transação registrada!')
      }
      setTxDialog(false)
      loadAll()
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSavingTx(false)
    }
  }

  const confirmDeleteTx = async () => {
    if (!deleteTxId) return
    try {
      await api(`/api/finance/transactions/${deleteTxId}`, { method: 'DELETE' })
      toast.success('Transação removida.')
      loadAll()
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setDeleteTxId(null)
    }
  }

  // ---- suppliers ----
  const openCreateSup = () => {
    setEditingSup(null)
    setSupForm({ ...emptySupplierForm })
    setSupDialog(true)
  }

  const openEditSup = (s: Supplier) => {
    setEditingSup(s)
    setSupForm({
      name: s.name, category: s.category, contact: s.contact || '',
      phone: s.phone || '', email: s.email || '', notes: s.notes || '',
    })
    setSupDialog(true)
  }

  const saveSup = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingSup(true)
    try {
      const payload = {
        name: supForm.name,
        category: supForm.category,
        contact: supForm.contact || null,
        phone: supForm.phone || null,
        email: supForm.email || null,
        notes: supForm.notes || null,
      }
      if (editingSup) {
        await api(`/api/finance/suppliers/${editingSup.id}`, { method: 'PUT', body: JSON.stringify(payload) })
        toast.success('Fornecedor atualizado!')
      } else {
        await api('/api/finance/suppliers', { method: 'POST', body: JSON.stringify(payload) })
        toast.success('Fornecedor cadastrado!')
      }
      setSupDialog(false)
      loadAll()
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSavingSup(false)
    }
  }

  const confirmDeleteSup = async () => {
    if (!deleteSupId) return
    try {
      await api(`/api/finance/suppliers/${deleteSupId}`, { method: 'DELETE' })
      toast.success('Fornecedor removido.')
      loadAll()
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setDeleteSupId(null)
    }
  }

  // ---- memberships ----
  const openCreateMemb = () => {
    setMembForm({ ...emptyMembForm })
    setMembDialog(true)
  }

  const saveMemb = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingMemb(true)
    try {
      await api('/api/finance/memberships', {
        method: 'POST',
        body: JSON.stringify({
          athleteId: membForm.athleteId,
          amount: Number(membForm.amount),
          dueDay: Number(membForm.dueDay),
        }),
      })
      toast.success('Mensalidade vinculada!')
      setMembDialog(false)
      loadAll()
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSavingMemb(false)
    }
  }

  const confirmDeleteMemb = async () => {
    if (!deleteMembId) return
    try {
      await api(`/api/finance/memberships/${deleteMembId}`, { method: 'DELETE' })
      toast.success('Mensalidade removida.')
      loadAll()
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setDeleteMembId(null)
    }
  }

  const togglePaid = async (m: Membership, monthKey: string, paid: boolean) => {
    try {
      await api(`/api/finance/memberships/${m.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ monthKey, paid }),
      })
      toast.success(paid ? 'Pagamento registrado!' : 'Pagamento removido.')
      loadAll()
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  const toggleMembStatus = async (m: Membership) => {
    try {
      await api(`/api/finance/memberships/${m.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: m.status === 'active' ? 'inactive' : 'active' }),
      })
      toast.success('Status atualizado!')
      loadAll()
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  // months for membership grid (last 6 + current)
  const monthKeys = useMemo(() => {
    const now = new Date()
    const arr: string[] = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      arr.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
    }
    return arr
  }, [])

  const exportTransactions = () => {
    exportToCsv(
      'fluxo-caixa',
      ['Data', 'Tipo', 'Categoria', 'Descrição', 'Valor', 'Status'],
      filteredTx.map((t) => ({
        date: format(new Date(t.date), 'dd/MM/yyyy'),
        type: t.type === 'income' ? 'Receita' : 'Despesa',
        category: t.category,
        description: t.description,
        amount: t.amount,
        status: t.status === 'paid' ? 'Pago' : 'Pendente',
      })),
      ['date', 'type', 'category', 'description', 'amount', 'status']
    )
  }

  if (loading) {
    return (
      <div>
        <PageHeader title="Financeiro" description="Fluxo de caixa, mensalidades e fornecedores." icon={<Wallet className="h-6 w-6" />} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}</div>
        <Skeleton className="mt-6 h-80" />
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title="Financeiro"
        description="Gerencie o fluxo de caixa, mensalidades e fornecedores."
        icon={<Wallet className="h-6 w-6" />}
        actions={canManage && (
          <Button onClick={openCreateTx}><Plus className="mr-2 h-4 w-4" /> Nova Transação</Button>
        )}
      />

      {/* Summary cards */}
      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Saldo atual" value={fmtBRL(summary.balance)} icon={<DollarSign className="h-5 w-5" />} accent={summary.balance >= 0 ? 'primary' : 'chart-3'} hint="Receitas - Despesas" />
          <StatCard label="Receitas" value={fmtBRL(summary.totalIncome)} icon={<TrendingUp className="h-5 w-5" />} accent="chart-1" hint={`${fmtBRL(summary.pendingIncome)} pendente`} />
          <StatCard label="Despesas" value={fmtBRL(summary.totalExpense)} icon={<TrendingDown className="h-5 w-5" />} accent="chart-3" hint={`${fmtBRL(summary.pendingExpense)} pendente`} />
          <StatCard label="Mensalidades ativas" value={memberships.filter((m) => m.status === 'active').length} icon={<Users className="h-5 w-5" />} accent="chart-2" />
        </div>
      )}

      <Tabs value={tab} onValueChange={setTab} className="mt-6">
        <TabsList>
          <TabsTrigger value="cashflow">Fluxo de Caixa</TabsTrigger>
          <TabsTrigger value="memberships">Mensalidades</TabsTrigger>
          <TabsTrigger value="suppliers">Fornecedores</TabsTrigger>
        </TabsList>

        {/* ===================== FLUXO DE CAIXA ===================== */}
        <TabsContent value="cashflow" className="space-y-6">
          {summary && summary.monthlyData.length > 0 && (
            <div className="grid gap-4 lg:grid-cols-2">
              {/* Monthly bar chart */}
              <Card>
                <CardContent className="p-5">
                  <h3 className="mb-4 font-semibold">Receitas vs Despesas por mês</h3>
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={summary.monthlyData.map((d) => ({ ...d, month: monthLabel(d.month) }))}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" tickLine={false} axisLine={false} />
                      <YAxis tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" tickLine={false} axisLine={false} width={70} tickFormatter={(v) => `R$${v}`} />
                      <Tooltip
                        contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                        formatter={(v: any) => fmtBRL(v)}
                      />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="income" name="Receitas" fill="#10b981" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="expense" name="Despesas" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Expense by category donut */}
              <Card>
                <CardContent className="p-5">
                  <h3 className="mb-4 font-semibold">Despesas por categoria</h3>
                  {summary.expenseByCategory.length > 0 ? (
                    <div className="flex items-center gap-6">
                      <ResponsiveContainer width={160} height={160}>
                        <PieChart>
                          <Pie data={summary.expenseByCategory} dataKey="amount" nameKey="category" cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={2}>
                            {summary.expenseByCategory.map((_, i) => (
                              <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(v: any) => fmtBRL(v)} contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="flex-1 space-y-1.5">
                        {summary.expenseByCategory.map((c, i) => (
                          <div key={c.category} className="flex items-center justify-between gap-2 text-sm">
                            <div className="flex items-center gap-2">
                              <span className="h-2.5 w-2.5 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                              <span>{c.category}</span>
                            </div>
                            <span className="font-medium tabular-nums">{fmtBRL(c.amount)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">Sem despesas registradas.</p>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* Transaction list */}
          <SectionCard
            title="Transações"
            description={`${filteredTx.length} registro(s)`}
            actions={
              <div className="flex items-center gap-2">
                <Select value={txFilter} onValueChange={setTxFilter}>
                  <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas</SelectItem>
                    <SelectItem value="income">Receitas</SelectItem>
                    <SelectItem value="expense">Despesas</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="outline" size="sm" onClick={exportTransactions}>
                  <Download className="mr-1.5 h-3.5 w-3.5" /> CSV
                </Button>
              </div>
            }
          >
            {filteredTx.length === 0 ? (
              <EmptyState icon={<Wallet className="h-6 w-6" />} title="Nenhuma transação" description={canManage ? 'Registre a primeira transação.' : undefined} action={canManage && <Button onClick={openCreateTx}><Plus className="mr-2 h-4 w-4" /> Nova</Button>} />
            ) : (
              <div className="space-y-2 max-h-[500px] overflow-y-auto">
                {filteredTx.map((t, i) => {
                  const isIncome = t.type === 'income'
                  return (
                    <motion.div
                      key={t.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.02 }}
                      className={cn(
                        'flex items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/30',
                        isIncome ? 'border-l-4 border-l-emerald-500' : 'border-l-4 border-l-rose-500'
                      )}
                    >
                      <div className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
                        isIncome ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300'
                      )}>
                        {isIncome ? <ArrowUpCircle className="h-5 w-5" /> : <ArrowDownCircle className="h-5 w-5" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{t.description}</p>
                        <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                          <span>{t.category}</span>
                          <span>·</span>
                          <span>{format(new Date(t.date), 'dd/MM/yyyy', { locale: ptBR })}</span>
                          {t.supplier && <><span>·</span><span className="truncate">{t.supplier.name}</span></>}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={cn('font-bold tabular-nums', isIncome ? 'text-emerald-600' : 'text-rose-600')}>
                          {isIncome ? '+' : '-'}{fmtBRL(t.amount)}
                        </p>
                        {t.status === 'pending' ? (
                          <Badge variant="secondary" className="mt-0.5 bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300 text-[10px]">
                            <Clock className="mr-1 h-3 w-3" /> Pendente
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="mt-0.5 bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 text-[10px]">
                            <Check className="mr-1 h-3 w-3" /> Pago
                          </Badge>
                        )}
                      </div>
                      {canManage && (
                        <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditTx(t)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setDeleteTxId(t.id)}>
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        </div>
                      )}
                    </motion.div>
                  )
                })}
              </div>
            )}
          </SectionCard>
        </TabsContent>

        {/* ===================== MENSALIDADES ===================== */}
        <TabsContent value="memberships" className="space-y-6">
          {canManage && (
            <div className="flex justify-end">
              <Button onClick={openCreateMemb}><Plus className="mr-2 h-4 w-4" /> Vincular Mensalidade</Button>
            </div>
          )}

          {memberships.length === 0 ? (
            <EmptyState icon={<Users className="h-6 w-6" />} title="Nenhuma mensalidade vinculada" description="Vincule atletas para controlar mensalidades." action={canManage && <Button onClick={openCreateMemb}><Plus className="mr-2 h-4 w-4" /> Vincular</Button>} />
          ) : (
            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/40">
                        <th className="p-3 text-left font-medium">Atleta</th>
                        <th className="p-3 text-center font-medium">Valor</th>
                        <th className="p-3 text-center font-medium">Vencimento</th>
                        <th className="p-3 text-center font-medium">Status</th>
                        {monthKeys.map((mk) => (
                          <th key={mk} className="p-2 text-center font-medium text-xs">{monthLabel(mk)}</th>
                        ))}
                        {canManage && <th className="p-3"></th>}
                      </tr>
                    </thead>
                    <tbody>
                      {memberships.map((m) => (
                        <tr key={m.id} className="border-b last:border-0 hover:bg-muted/30">
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                                {m.athlete?.profile?.name?.charAt(0) || '?'}
                              </div>
                              <span className="font-medium">{m.athlete?.profile?.name || 'Atleta'}</span>
                            </div>
                          </td>
                          <td className="p-3 text-center font-semibold tabular-nums">{fmtBRL(m.amount)}</td>
                          <td className="p-3 text-center text-muted-foreground">Dia {m.dueDay}</td>
                          <td className="p-3 text-center">
                            {m.status === 'active' ? (
                              <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">Ativa</Badge>
                            ) : (
                              <Badge variant="secondary" className="bg-muted text-muted-foreground">Inativa</Badge>
                            )}
                          </td>
                          {monthKeys.map((mk) => {
                            const paid = m.monthsPaid.includes(mk)
                            return (
                              <td key={mk} className="p-2 text-center">
                                {canManage ? (
                                  <button
                                    onClick={() => togglePaid(m, mk, !paid)}
                                    className={cn(
                                      'flex h-7 w-7 items-center justify-center rounded-md transition-colors',
                                      paid ? 'bg-emerald-500 text-white' : 'bg-muted text-muted-foreground hover:bg-emerald-100 hover:text-emerald-600'
                                    )}
                                    title={paid ? 'Pago — clicar para remover' : 'Marcar como pago'}
                                  >
                                    {paid ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                                  </button>
                                ) : (
                                  paid
                                    ? <span className="inline-flex h-6 w-6 items-center justify-center rounded bg-emerald-100 text-emerald-600"><Check className="h-3.5 w-3.5" /></span>
                                    : <span className="inline-flex h-6 w-6 items-center justify-center rounded bg-muted text-muted-foreground"><X className="h-3.5 w-3.5" /></span>
                                )}
                              </td>
                            )
                          })}
                          {canManage && (
                            <td className="p-3">
                              <div className="flex items-center justify-end gap-1">
                                <Switch checked={m.status === 'active'} onCheckedChange={() => toggleMembStatus(m)} />
                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setDeleteMembId(m.id)}>
                                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                                </Button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* ===================== FORNECEDORES ===================== */}
        <TabsContent value="suppliers" className="space-y-6">
          {canManage && (
            <div className="flex justify-end">
              <Button onClick={openCreateSup}><Plus className="mr-2 h-4 w-4" /> Novo Fornecedor</Button>
            </div>
          )}

          {suppliers.length === 0 ? (
            <EmptyState icon={<Building2 className="h-6 w-6" />} title="Nenhum fornecedor" description="Cadastre fornecedores para gerenciar contas a pagar." action={canManage && <Button onClick={openCreateSup}><Plus className="mr-2 h-4 w-4" /> Cadastrar</Button>} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {suppliers.map((s, i) => {
                const txCount = transactions.filter((t) => t.supplierId === s.id).length
                const totalSpent = transactions
                  .filter((t) => t.supplierId === s.id && t.type === 'expense' && t.status === 'paid')
                  .reduce((sum, t) => sum + t.amount, 0)
                return (
                  <motion.div key={s.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                    <Card className="group transition-all hover:shadow-lg">
                      <CardContent className="p-5">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                              <Building2 className="h-5 w-5" />
                            </div>
                            <div>
                              <p className="font-semibold leading-tight">{s.name}</p>
                              <Badge variant="outline" className="mt-1 text-[10px]">{s.category}</Badge>
                            </div>
                          </div>
                          {canManage && (
                            <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditSup(s)}>
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setDeleteSupId(s.id)}>
                                <Trash2 className="h-3.5 w-3.5 text-destructive" />
                              </Button>
                            </div>
                          )}
                        </div>
                        <div className="mt-4 space-y-1.5 text-sm">
                          {s.contact && <p className="text-muted-foreground"><span className="font-medium text-foreground">Contato:</span> {s.contact}</p>}
                          {s.phone && <p className="flex items-center gap-1.5 text-muted-foreground"><Phone className="h-3.5 w-3.5" /> {s.phone}</p>}
                          {s.email && <p className="flex items-center gap-1.5 text-muted-foreground truncate"><Mail className="h-3.5 w-3.5 shrink-0" /> {s.email}</p>}
                          {s.notes && <p className="mt-2 rounded-lg bg-muted/40 p-2 text-xs text-muted-foreground">{s.notes}</p>}
                        </div>
                        <div className="mt-4 flex items-center justify-between border-t pt-3 text-xs">
                          <span className="text-muted-foreground">{txCount} transação(ões)</span>
                          <span className="font-semibold tabular-nums">{fmtBRL(totalSpent)}</span>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* ===== Dialog: Transaction ===== */}
      <Dialog open={txDialog} onOpenChange={setTxDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingTx ? 'Editar transação' : 'Nova transação'}</DialogTitle>
            <DialogDescription>{editingTx ? 'Atualize os dados da transação.' : 'Registre uma receita ou despesa.'}</DialogDescription>
          </DialogHeader>
          <form onSubmit={saveTx} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Tipo</Label>
                <Select value={txForm.type} onValueChange={(v) => setTxForm({ ...txForm, type: v as TransactionType })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="income">Receita</SelectItem>
                    <SelectItem value="expense">Despesa</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={txForm.status} onValueChange={(v) => setTxForm({ ...txForm, status: v as 'paid' | 'pending' })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="paid">Pago</SelectItem>
                    <SelectItem value="pending">Pendente</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Categoria</Label>
              <Select value={txForm.category} onValueChange={(v) => setTxForm({ ...txForm, category: v })}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {(txForm.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Descrição *</Label>
              <Input required value={txForm.description} onChange={(e) => setTxForm({ ...txForm, description: e.target.value })} placeholder="Ex: Mensalidade janeiro" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Valor (R$) *</Label>
                <Input required type="number" min="0" step="0.01" value={txForm.amount} onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Data *</Label>
                <Input required type="date" value={txForm.date} onChange={(e) => setTxForm({ ...txForm, date: e.target.value })} />
              </div>
            </div>
            {suppliers.length > 0 && txForm.type === 'expense' && (
              <div className="space-y-2">
                <Label>Fornecedor</Label>
                <Select value={txForm.supplierId} onValueChange={(v) => setTxForm({ ...txForm, supplierId: v === 'none' ? '' : v })}>
                  <SelectTrigger><SelectValue placeholder="Sem fornecedor" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sem fornecedor</SelectItem>
                    {suppliers.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {athletes.length > 0 && txForm.type === 'income' && (
              <div className="space-y-2">
                <Label>Atleta (opcional)</Label>
                <Select value={txForm.athleteId} onValueChange={(v) => setTxForm({ ...txForm, athleteId: v === 'none' ? '' : v })}>
                  <SelectTrigger><SelectValue placeholder="Sem atleta vinculado" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sem atleta</SelectItem>
                    {athletes.map((a) => (
                      <SelectItem key={a.id} value={a.id}>{a.profile?.name || 'Atleta'}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTxDialog(false)}>Cancelar</Button>
              <Button type="submit" disabled={savingTx}>{savingTx ? 'Salvando...' : 'Salvar'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ===== Dialog: Supplier ===== */}
      <Dialog open={supDialog} onOpenChange={setSupDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingSup ? 'Editar fornecedor' : 'Novo fornecedor'}</DialogTitle>
            <DialogDescription>{editingSup ? 'Atualize os dados do fornecedor.' : 'Cadastre um fornecedor ou parceiro.'}</DialogDescription>
          </DialogHeader>
          <form onSubmit={saveSup} className="space-y-4">
            <div className="space-y-2">
              <Label>Nome / Empresa *</Label>
              <Input required value={supForm.name} onChange={(e) => setSupForm({ ...supForm, name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Categoria</Label>
              <Select value={supForm.category} onValueChange={(v) => setSupForm({ ...supForm, category: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SUPPLIER_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Contato</Label>
                <Input value={supForm.contact} onChange={(e) => setSupForm({ ...supForm, contact: e.target.value })} placeholder="Pessoa responsável" />
              </div>
              <div className="space-y-2">
                <Label>Telefone</Label>
                <Input value={supForm.phone} onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })} placeholder="(11) 9999-9999" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>E-mail</Label>
              <Input type="email" value={supForm.email} onChange={(e) => setSupForm({ ...supForm, email: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Observações</Label>
              <Textarea rows={2} value={supForm.notes} onChange={(e) => setSupForm({ ...supForm, notes: e.target.value })} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setSupDialog(false)}>Cancelar</Button>
              <Button type="submit" disabled={savingSup}>{savingSup ? 'Salvando...' : 'Salvar'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ===== Dialog: Membership ===== */}
      <Dialog open={membDialog} onOpenChange={setMembDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Vincular mensalidade</DialogTitle>
            <DialogDescription>Selecione um atleta e defina o valor mensal.</DialogDescription>
          </DialogHeader>
          <form onSubmit={saveMemb} className="space-y-4">
            <div className="space-y-2">
              <Label>Atleta *</Label>
              <Select value={membForm.athleteId} onValueChange={(v) => setMembForm({ ...membForm, athleteId: v })}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {athletes
                    .filter((a) => !memberships.some((m) => m.athleteId === a.id))
                    .map((a) => (
                      <SelectItem key={a.id} value={a.id}>{a.profile?.name || 'Atleta'}</SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Valor (R$) *</Label>
                <Input required type="number" min="0" step="0.01" value={membForm.amount} onChange={(e) => setMembForm({ ...membForm, amount: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Dia de vencimento</Label>
                <Input type="number" min="1" max="28" value={membForm.dueDay} onChange={(e) => setMembForm({ ...membForm, dueDay: e.target.value })} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setMembDialog(false)}>Cancelar</Button>
              <Button type="submit" disabled={savingMemb}>{savingMemb ? 'Salvando...' : 'Vincular'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ===== AlertDialogs ===== */}
      <AlertDialog open={!!deleteTxId} onOpenChange={(o) => !o && setDeleteTxId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover transação?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteTx} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Remover</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deleteSupId} onOpenChange={(o) => !o && setDeleteSupId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover fornecedor?</AlertDialogTitle>
            <AlertDialogDescription>O fornecedor será removido. Transações vinculadas não serão afetadas.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteSup} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Remover</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deleteMembId} onOpenChange={(o) => !o && setDeleteMembId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover mensalidade?</AlertDialogTitle>
            <AlertDialogDescription>O vínculo de mensalidade do atleta será removido.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteMemb} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Remover</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
