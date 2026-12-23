import { useState, useEffect, useCallback } from 'react';
import { Layers, Loader2, Power, Trash2 } from 'lucide-react';
import { strategiesApi, type Strategy } from '../services/strategies';

const errorMessage = (e: unknown, fallback: string) => {
  const msg = (e as Error)?.message;
  if (msg === 'STRATEGY_IN_USE') return 'Estratégia em uso (possui sinais ou rotas).';
  if (msg === 'STRATEGY_NOT_FOUND') return 'Estratégia não encontrada.';
  return fallback;
};

export default function StrategiesPage() {
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await strategiesApi.list();
      setStrategies(Array.isArray(list) ? list : []);
    } catch (e) {
      setError(errorMessage(e, 'Não foi possível carregar as estratégias.'));
      setStrategies([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleToggle = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      const updated = await strategiesApi.toggle(id);
      setStrategies((prev) => prev.map((s) => (s.id === id ? updated : s)));
    } catch (e) {
      setError(errorMessage(e, 'Falha ao alterar status.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = async (id: string) => {
    if (!confirm('Excluir esta estratégia?')) return;
    setBusyId(id);
    setError(null);
    try {
      await strategiesApi.remove(id);
      setStrategies((prev) => prev.filter((s) => s.id !== id));
    } catch (e) {
      setError(errorMessage(e, 'Falha ao excluir.'));
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <section className="panel">
        <div className="activity-empty">
          <div className="activity-empty-icon"><Loader2 size={22} className="spin" /></div>
          <strong>Carregando...</strong>
        </div>
      </section>
    );
  }

  if (error && strategies.length === 0) {
    return (
      <section className="panel">
        <div className="activity-empty">
          <strong className="text-danger">{error}</strong>
          <button className="strategy-btn" onClick={load}>Tentar novamente</button>
        </div>
      </section>
    );
  }

  if (strategies.length === 0) {
    return (
      <section className="panel">
        <div className="activity-empty">
          <div className="activity-empty-icon"><Layers size={22} /></div>
          <strong>Nenhuma estratégia cadastrada</strong>
          <p>As estratégias criadas aparecerão aqui.</p>
        </div>
      </section>
    );
  }

  return (
    <>
      {error && <p className="text-danger">{error}</p>}
      <div className="strategy-grid">
        {strategies.map((s) => (
          <section key={s.id} className="panel strategy-card">
            <div className="strategy-header">
              <strong>{s.name}</strong>
              <span className={`strategy-badge ${s.isActive ? 'on' : 'off'}`}>
                {s.isActive ? 'Ativa' : 'Inativa'}
              </span>
            </div>

            <p className="strategy-desc">{s.description || 'Sem descrição.'}</p>

            <small className="strategy-meta">
              {s.mode === 'LIVE' ? 'Live' : 'Dry run'} · risco {s.riskPercent}% · máx.{' '}
              {s.maxPositions} posições · {s._count?.signals ?? 0} sinais
            </small>

            {s.symbols?.length > 0 && (
              <small className="strategy-meta">Ativos: {s.symbols.join(', ')}</small>
            )}

            {s.createdAt && (
              <small className="strategy-date">
                Criada em {new Date(s.createdAt).toLocaleDateString('pt-BR')}
              </small>
            )}

            <div className="strategy-actions">
              <button
                className="strategy-btn"
                disabled={busyId === s.id}
                onClick={() => handleToggle(s.id)}
              >
                {busyId === s.id ? <Loader2 size={14} className="spin" /> : <Power size={14} />}{' '}
                {s.isActive ? 'Desativar' : 'Ativar'}
              </button>
              <button
                className="strategy-btn danger"
                disabled={busyId === s.id}
                onClick={() => handleRemove(s.id)}
                title="Excluir"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
