// Watches saved progress on every screen: when a quest goal is met, records it and says so briefly.
import { useEffect, useState } from 'preact/hooks';
import { badgesCompletedBy, newlyDone, type Badge, type Quest } from '../lib/quests';
import { completeQuests, getSave, useSave } from '../lib/store';
import { play } from '../lib/sound';
import { BadgeMedal } from './BadgeMedal';
import { Ruby } from './Ruby';

interface Note {
  quests: Quest[];
  badges: Badge[];
  key: number;
}

export function QuestToast() {
  const save = useSave();
  const [note, setNote] = useState<Note | null>(null);

  useEffect(() => {
    const done = newlyDone(save);
    if (!done.length) return;
    completeQuests(done.map((q) => q.id));
    setNote({ quests: done, badges: badgesCompletedBy(done, getSave()), key: Date.now() });
  }, [save]);

  useEffect(() => {
    if (!note) return;
    // after the lab's own "found" chime, so the two do not pile up
    const chime = setTimeout(() => play(note.badges.length ? 'badge' : 'quest'), 450);
    const t = setTimeout(() => setNote(null), note.badges.length ? 8000 : 5000);
    return () => {
      clearTimeout(chime);
      clearTimeout(t);
    };
  }, [note?.key]);

  if (!note) return null;
  const q = note.quests[0];
  const b = note.badges[0];
  return (
    <div class="toast-layer" role="status">
      <a class="toast" href={`#/quest/${q.id}`} onClick={() => setNote(null)} data-badge={Boolean(b)}>
        {b && <BadgeMedal id={b.id} earned size={52} />}
        <span class="toast-text">
          <span class="toast-eyebrow">
            <Ruby text={b ? 'バッジをもらった！' : 'クエスト{達成|たっせい}！'} />
          </span>
          <span class="toast-title">
            <Ruby text={b ? b.name : q.title} />
          </span>
          {note.quests.length > 1 && <span class="toast-more">ほか {note.quests.length - 1}つ</span>}
        </span>
      </a>
    </div>
  );
}
