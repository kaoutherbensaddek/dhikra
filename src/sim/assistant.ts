// Rule-based intent matching that stands in for speech understanding in the POC.
// No AI model is used: replies are built from the patient's local data.
import { useStore, isToday, scheduledAt } from '@/store/useStore';
import { dist, walkMinutes } from '@/sim/geo';
import { fmtDate, fmtHHMM, fmtTime } from '@/utils/time';
import type { Lang } from '@/store/types';

export type AssistantAction =
  | { type: 'nav'; screen: string; params?: Record<string, unknown> }
  | { type: 'startNav'; placeId: string }
  | { type: 'call'; personId: string }
  | { type: 'sos' }
  | { type: 'comfort' }
  | { type: 'none' };

export type AssistantReply = { text: string; action: AssistantAction; intent: string };

const has = (s: string, words: string[]) => words.some((w) => s.includes(w));
const ROOM: Record<string, Record<Lang, string>> = {
  'Living room': { en: 'living room', fr: 'salon', ar: 'غرفة الجلوس' },
  Kitchen: { en: 'kitchen', fr: 'cuisine', ar: 'المطبخ' },
  Bedroom: { en: 'bedroom', fr: 'chambre', ar: 'غرفة النوم' },
  Entrance: { en: 'entrance', fr: 'entrée', ar: 'المدخل' },
  Bathroom: { en: 'bathroom', fr: 'salle de bain', ar: 'الحمام' },
};
const room = (r: string, l: Lang) => ROOM[r]?.[l] ?? r.toLowerCase();

const OBJECT_WORDS: Record<string, string[]> = {
  keys: ['key', 'clé', 'cle', 'clef', 'مفتاح', 'مفاتيح'],
  phone: ['phone', 'téléphone', 'telephone', 'portable', 'هاتف', 'تلفون'],
  wallet: ['wallet', 'portefeuille', 'محفظة', 'purse'],
  meds: ['medication box', 'pill box', 'pillbox', 'boîte', 'علبة الدواء'],
  bottle: ['bottle', 'bouteille', 'قارورة', 'زجاجة'],
};

const PLACE_WORDS: Record<string, string[]> = {
  park: ['park', 'parc', 'حديقة', 'jardin'],
  mosque: ['mosque', 'mosquée', 'mosquee', 'مسجد', 'جامع'],
  grocery: ['grocery', 'shop', 'store', 'épicerie', 'epicerie', 'magasin', 'بقالة', 'محل', 'hassan'],
  clinic: ['clinic', 'doctor', 'clinique', 'médecin', 'عيادة', 'طبيب'],
  amina_house: ['amina’s house', "amina's house", 'daughter’s house', "daughter's house", 'chez amina', 'بيت أمينة', 'maison d’amina', "maison d'amina"],
  home: ['home', 'maison', 'بيت', 'منزل', 'house'],
};

const PERSON_WORDS: Record<string, string[]> = {
  amina: ['amina', 'daughter', 'fille', 'أمينة', 'ابنتي', 'بنتي'],
  karim: ['karim', 'son', 'fils', 'كريم', 'ابني'],
  fatima: ['fatima', 'sister', 'sœur', 'soeur', 'فاطمة', 'أختي'],
  sara: ['sara', 'nurse', 'infirmière', 'سارة', 'الممرضة'],
};

export function answer(raw: string): AssistantReply {
  const s = useStore.getState();
  const lang = s.settings.lang;
  const q = raw.toLowerCase().trim();
  const now = s.now();
  const L = (t: Record<Lang, string>) => t[lang] ?? t.en;

  // 1. Emergency / help
  if (has(q, ['help me', 'i need help', 'emergency', 'sos', 'au secours', 'aide-moi', 'aidez', 'besoin d’aide', "besoin d'aide", 'ساعدني', 'نجدة', 'أحتاج مساعدة', 'النجدة'])) {
    return { intent: 'help', text: L({ en: 'I am here with you. Do you want me to send a help request to Amina and Karim now?', fr: 'Je suis là. Voulez-vous que j’envoie une demande d’aide à Amina et Karim ?', ar: 'أنا معك. هل تريد أن أرسل طلب مساعدة إلى أمينة وكريم الآن؟' }), action: { type: 'sos' } };
  }
  // 2. Confusion / anxiety
  if (has(q, ['confused', 'lost', 'scared', 'afraid', 'worried', "don't know where", 'confus', 'perdu', 'peur', 'inquiet', 'مرتبك', 'خائف', 'ضائع', 'تائه', 'قلق'])) {
    return { intent: 'comfort', text: L({ en: 'You are safe, Ahmed. I am here with you. Let us take a slow breath together. I will show you some familiar faces.', fr: 'Vous êtes en sécurité, Ahmed. Je suis là. Respirons doucement ensemble.', ar: 'أنت في أمان يا أحمد. أنا معك. لنتنفس ببطء معاً.' }), action: { type: 'comfort' } };
  }
  // 3. Who is this
  if (has(q, ['who is this', 'who is that', 'who is it', "who's this", 'qui est', 'من هذا', 'من هذه', 'من هو', 'من هي'])) {
    return { intent: 'who', text: L({ en: 'Let me look through your glasses.', fr: 'Je regarde avec vos lunettes.', ar: 'سأنظر عبر نظارتك.' }), action: { type: 'nav', screen: 'face', params: { autoScan: true } } };
  }
  // 6. Call someone
  if (has(q, ['call', 'contact', 'ring ', 'speak to', 'talk to', 'appelle', 'appeler', 'contacter', 'اتصل', 'كلم', 'أكلم'])) {
    for (const [id, words] of Object.entries(PERSON_WORDS)) {
      if (has(q, words)) {
        const p = s.people.find((x) => x.id === id);
        if (p) return { intent: 'call', text: L({ en: `Calling ${p.name}, your ${p.relationship}.`, fr: `J’appelle ${p.name}.`, ar: `أتصل بـ${p.name}.` }), action: { type: 'call', personId: id } };
      }
    }
    return { intent: 'call', text: L({ en: 'Who would you like to call? Here is your family.', fr: 'Qui voulez-vous appeler ?', ar: 'بمن تريد أن تتصل؟' }), action: { type: 'nav', screen: 'contacts' } };
  }
  // 4. Where are my objects
  for (const [id, words] of Object.entries(OBJECT_WORDS)) {
    if (has(q, words) && !has(q, ['when', 'quand', 'متى'])) {
      const o = s.objects.find((x) => x.id === id);
      if (!o) break;
      const plural = o.name.endsWith('s');
      const text = L({
        en: `Your ${o.name.toLowerCase()} ${plural ? 'are' : 'is'} in the ${room(o.room, 'en')}, ${o.spot}. I saw ${plural ? 'them' : 'it'} there at ${fmtTime(o.lastSeen)}.`,
        fr: `${o.name} : dans la ${room(o.room, 'fr')} (${o.spot}). Vu à ${fmtTime(o.lastSeen, 'fr')}.`,
        ar: `${o.name}: في ${room(o.room, 'ar')}. رأيتها هناك الساعة ${fmtTime(o.lastSeen, 'ar')}.`,
      });
      return { intent: 'find', text, action: { type: 'nav', screen: 'objects', params: { focus: id } } };
    }
  }
  // 5. Medication
  if (has(q, ['medication', 'medicine', 'pill', 'tablet', 'médicament', 'medicament', 'cachet', 'دواء', 'الدواء', 'حبوب'])) {
    const meds = s.reminders.filter((r) => r.type === 'medication' && isToday(r, now)).sort((a, b) => a.time.localeCompare(b.time));
    const next = meds.find((r) => {
      const st = s.reminderStatus(r);
      return st === 'upcoming' || st === 'due' || st === 'snoozed';
    });
    if (!next) return { intent: 'meds', text: L({ en: 'You have no more medication reminders today.', fr: 'Plus de rappel de médicament aujourd’hui.', ar: 'لا توجد تذكيرات دواء أخرى اليوم.' }), action: { type: 'nav', screen: 'reminders' } };
    const due = s.reminderStatus(next) === 'due';
    const mins = Math.round((scheduledAt(s, next.time, now) - now) / 60000);
    return {
      intent: 'meds',
      text: due
        ? L({ en: `It is time now: ${next.title}. ${next.prompt}`, fr: `C’est l’heure : ${next.title}.`, ar: `حان الوقت الآن: ${next.title}.` })
        : L({ en: `Your next medication is at ${fmtHHMM(next.time)}, in about ${mins} minutes. I will remind you.`, fr: `Prochain médicament à ${fmtHHMM(next.time, 'fr')}, dans environ ${mins} minutes.`, ar: `دواؤك القادم الساعة ${fmtHHMM(next.time, 'ar')}، بعد حوالي ${mins} دقيقة.` }),
      action: { type: 'nav', screen: 'reminders' },
    };
  }
  // 7. Places: take me / where is
  for (const [id, words] of Object.entries(PLACE_WORDS)) {
    if (has(q, words)) {
      const pl = s.places.find((x) => x.id === id);
      if (!pl) break;
      const d = dist(s.pos, pl);
      const wantsGo = has(q, ['take me', 'go to', 'bring me', 'guide', 'want to go', 'how do i get', 'ramène', 'emmène', 'aller', 'خذني', 'أريد الذهاب', 'وصلني', 'كيف أذهب']);
      if (d < 30) return { intent: 'place', text: L({ en: `You are at ${pl.name} right now. ${pl.description}`, fr: `Vous êtes à ${pl.name}.`, ar: `أنت الآن في ${pl.name}.` }), action: { type: 'none' } };
      if (wantsGo) return { intent: 'go', text: L({ en: `Okay. I will guide you to ${pl.name}. It is about ${walkMinutes(d * 1.3)} minutes on foot.`, fr: `D’accord, je vous guide vers ${pl.name}.`, ar: `حسناً، سأرشدك إلى ${pl.name}.` }), action: { type: 'startNav', placeId: id } };
      return { intent: 'where', text: L({ en: `${pl.name} is at ${pl.address}, about ${walkMinutes(d * 1.3)} minutes walk from here. ${pl.description} Say “take me there” and I will guide you.`, fr: `${pl.name} se trouve ${pl.address}, à environ ${walkMinutes(d * 1.3)} minutes à pied.`, ar: `${pl.name} في ${pl.address}، على بعد حوالي ${walkMinutes(d * 1.3)} دقائق مشياً.` }), action: { type: 'nav', screen: 'placeDetail', params: { id } } };
    }
  }
  // 8. Time and date
  if (has(q, ['time', 'day', 'date', 'today', 'heure', 'jour', 'aujourd', 'الساعة', 'اليوم', 'التاريخ', 'الوقت'])) {
    return { intent: 'time', text: L({ en: `It is ${fmtTime(now)} on ${fmtDate(now)}. Amina is coming to see you at five.`, fr: `Il est ${fmtTime(now, 'fr')}, ${fmtDate(now, 'fr')}.`, ar: `الساعة ${fmtTime(now, 'ar')}، ${fmtDate(now, 'ar')}.` }), action: { type: 'none' } };
  }
  // 9. My day
  if (has(q, ['plan', 'schedule', 'what do i', 'programme', 'برنامج', 'ماذا أفعل'])) {
    return { intent: 'day', text: L({ en: 'Here is your day.', fr: 'Voici votre journée.', ar: 'هذا يومك.' }), action: { type: 'nav', screen: 'reminders' } };
  }
  return {
    intent: 'fallback',
    text: L({ en: 'Sorry, I did not understand. You can ask me “Who is this?”, “Where are my keys?” or “Take me home”.', fr: 'Désolé, je n’ai pas compris. Essayez « Qui est-ce ? » ou « Où sont mes clés ? ».', ar: 'عذراً، لم أفهم. يمكنك أن تسأل: من هذا؟ أو أين مفاتيحي؟' }),
    action: { type: 'none' },
  };
}

export const SUGGESTIONS: Record<Lang, string[]> = {
  en: ['Who is this?', 'Where are my keys?', 'When is my medication?', 'Take me home', 'How can I contact my daughter?', 'I feel confused', 'I need help'],
  fr: ['Qui est-ce ?', 'Où sont mes clés ?', 'Quand est mon médicament ?', 'Ramène-moi à la maison', 'Appeler ma fille', 'Je suis confus', 'J’ai besoin d’aide'],
  ar: ['من هذا؟', 'أين مفاتيحي؟', 'متى دوائي؟', 'خذني إلى البيت', 'اتصل بابنتي', 'أشعر بالارتباك', 'أحتاج مساعدة'],
};
