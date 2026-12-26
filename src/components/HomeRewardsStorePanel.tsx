import { CheckCircle2, Gift, Plus, Star, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import { playCelebrationSound, playCorrectSound } from '../lib/soundEffects';
import { STAR_BANK_EVENT, getTotalAvailableStars, spendRewardStars } from '../lib/starBank';

interface HomeRewardsStorePanelProps {
  masteredCount: number;
  studentId?: string | null;
}

interface RewardItem {
  id: string;
  title: string;
  cost: number;
}

interface RedemptionRequest {
  id: string;
  title: string;
  cost: number;
  date: string;
  approved: boolean;
}

const DEFAULT_REWARDS: RewardItem[] = [
  { id: 'rw-play', title: '٣٠ دقيقة لعب إضافي', cost: 25 },
  { id: 'rw-treat', title: 'تحلية أو عصير مفضل', cost: 40 },
  { id: 'rw-movie', title: 'اختيار فيلم عائلي', cost: 60 },
  { id: 'rw-trip', title: 'خروجة نهاية الأسبوع', cost: 100 },
];

function rewardsKey(studentId?: string | null): string {
  return `alidrisi_home_rewards_v1_${studentId || 'guest'}`;
}

function requestsKey(studentId?: string | null): string {
  return `alidrisi_home_requests_v1_${studentId || 'guest'}`;
}

export function HomeRewardsStorePanel({ masteredCount, studentId }: HomeRewardsStorePanelProps) {
  const [rewards, setRewards] = useState<RewardItem[]>(() => {
    try {
      const raw = localStorage.getItem(rewardsKey(studentId));
      const parsed = raw ? (JSON.parse(raw) as RewardItem[]) : null;
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_REWARDS;
    } catch {
      return DEFAULT_REWARDS;
    }
  });
  const [requests, setRequests] = useState<RedemptionRequest[]>(() => {
    try {
      const raw = localStorage.getItem(requestsKey(studentId));
      return raw ? (JSON.parse(raw) as RedemptionRequest[]) : [];
    } catch {
      return [];
    }
  });
  const [newTitle, setNewTitle] = useState('');
  const [newCost, setNewCost] = useState('30');
  const [notice, setNotice] = useState('');
  const [starRev, setStarRev] = useState(0);

  useEffect(() => {
    const onStars = () => setStarRev((n) => n + 1);
    window.addEventListener(STAR_BANK_EVENT, onStars);
    return () => window.removeEventListener(STAR_BANK_EVENT, onStars);
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(rewardsKey(studentId));
      const parsed = raw ? (JSON.parse(raw) as RewardItem[]) : null;
      setRewards(Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_REWARDS);
    } catch {
      setRewards(DEFAULT_REWARDS);
    }
    try {
      const rawReq = localStorage.getItem(requestsKey(studentId));
      setRequests(rawReq ? (JSON.parse(rawReq) as RedemptionRequest[]) : []);
    } catch {
      setRequests([]);
    }
  }, [studentId]);

  void starRev;
  const availableStars = getTotalAvailableStars(masteredCount, studentId);

  const saveRewards = (next: RewardItem[]) => {
    setRewards(next);
    try {
      localStorage.setItem(rewardsKey(studentId), JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const saveRequests = (next: RedemptionRequest[]) => {
    setRequests(next);
    try {
      localStorage.setItem(requestsKey(studentId), JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const addReward = () => {
    const costNum = Math.max(5, Number(newCost) || 20);
    if (!newTitle.trim()) return;
    saveRewards([...rewards, { id: `rw-${Date.now()}`, title: newTitle.trim(), cost: costNum }]);
    setNewTitle('');
    setNewCost('30');
    playCorrectSound();
  };

  const redeem = (item: RewardItem) => {
    if (availableStars < item.cost) {
      setNotice(`تحتاج ${toArabicDigits(item.cost - availableStars)} نجمة إضافية للحصول على «${item.title}».`);
      return;
    }
    const ok = spendRewardStars(item.cost, masteredCount, studentId);
    if (!ok) return;
    const req: RedemptionRequest = {
      id: `req-${Date.now()}`,
      title: item.title,
      cost: item.cost,
      date: new Date().toLocaleDateString('ar-EG'),
      approved: false,
    };
    saveRequests([req, ...requests].slice(0, 20));
    setNotice(`تم إرسال طلب استبدال «${item.title}» إلى ولي الأمر!`);
    playCelebrationSound();
  };

  const approveRequest = (id: string) => {
    saveRequests(requests.map((r) => (r.id === id ? { ...r, approved: true } : r)));
    playCorrectSound();
  };

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-4 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-ink flex items-center gap-2">
            <Gift className="w-5 h-5 text-rose-500" aria-hidden="true" />
            متجر «مكافآت البيت» بالنجوم
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted">
            يضيف ولي الأمر مكافآت منزلية حقيقية ويستبدلها الطالب بالنجوم التي جمعها بالمذاكرة!
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-amber-50 border border-amber-300 text-amber-800 text-sm font-extrabold tabular-nums shrink-0">
          <Star className="w-4 h-4 fill-amber-400 text-amber-500" aria-hidden="true" />
          رصيدك: {toArabicDigits(availableStars)} نجمة
        </span>
      </div>

      {notice && (
        <div className="rounded-xl bg-[#EEF4FF] border border-[#93C5FD] px-4 py-2.5 text-xs font-bold text-[#15489E]">
          {notice}
        </div>
      )}

      {/* Rewards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {rewards.map((item) => {
          const canAfford = availableStars >= item.cost;
          return (
            <div
              key={item.id}
              className="rounded-xl border border-border-hairline bg-canvas p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display text-sm font-extrabold text-ink">{item.title}</h3>
                <button
                  type="button"
                  onClick={() => saveRewards(rewards.filter((r) => r.id !== item.id))}
                  aria-label="حذف المكافأة"
                  className="p-1 rounded-lg text-ink-muted hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-border-hairline/70">
                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-700 tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
                  {toArabicDigits(item.cost)}
                </span>
                <button
                  type="button"
                  onClick={() => redeem(item)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    canAfford
                      ? 'bg-rose-600 text-white hover:bg-rose-700'
                      : 'bg-surface-muted text-ink-muted'
                  }`}
                >
                  استبدال
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Custom Parent Reward */}
      <div className="rounded-xl border border-border-hairline bg-canvas p-4 flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="مكافأة جديدة من ولي الأمر (مثال: كرة قدم جديدة)"
          className="flex-1 px-3 py-2 rounded-xl border border-border-hairline bg-surface text-xs font-bold text-ink focus:border-[#15489E] focus:outline-none"
        />
        <input
          type="number"
          min={5}
          max={500}
          value={newCost}
          onChange={(e) => setNewCost(e.target.value)}
          aria-label="عدد النجوم المطلوبة"
          className="w-24 px-3 py-2 rounded-xl border border-border-hairline bg-surface text-xs font-bold text-ink text-center focus:border-[#15489E] focus:outline-none"
        />
        <button
          type="button"
          onClick={addReward}
          disabled={!newTitle.trim()}
          className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-xl bg-[#15489E] text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          إضافة
        </button>
      </div>

      {/* Pending / Approved Parent Requests */}
      {requests.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-border-hairline">
          <h3 className="font-display text-sm font-extrabold text-ink">
            طلبات الاستبدال (موافقة ولي الأمر)
          </h3>
          <div className="space-y-2">
            {requests.map((req) => (
              <div
                key={req.id}
                className={`rounded-xl border px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs ${
                  req.approved
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                <span className="font-bold">
                  {req.title} ({toArabicDigits(req.cost)} نجمة) · {req.date}
                </span>
                {req.approved ? (
                  <span className="inline-flex items-center gap-1 font-extrabold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    تم التسليم
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => approveRequest(req.id)}
                    className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                  >
                    موافقة ولي الأمر
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
