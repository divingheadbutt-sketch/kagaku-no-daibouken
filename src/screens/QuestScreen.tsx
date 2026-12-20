// Quest board: guide posts, never locks. Every screen stays open whatever is done here.
import { BadgeMedal } from '../components/BadgeMedal';
import { Ruby } from '../components/Ruby';
import { badgeEarned, badges, isDone, quests, questsOf, type Quest } from '../lib/quests';
import { revealHint, useSave, type SaveData } from '../lib/store';

export function QuestScreen({ openId }: { openId: string | null }) {
  const save = useSave();
  const current = quests.find((q) => q.id === openId) ?? quests.find((q) => !isDone(q, save)) ?? quests[0];
  const doneCount = quests.filter((q) => isDone(q, save)).length;

  return (
    <section class="quest-screen">
      <header class="quest-head">
        <h1 class="screen-title">クエスト</h1>
        <p class="dex-count">
          <Ruby text="できたクエスト" />
          <b>
            {doneCount}
            <span> / {quests.length}</span>
          </b>
        </p>
      </header>

      <ul class="badge-shelf" aria-label="バッジ">
        {badges.map((b) => {
          const earned = badgeEarned(b, save);
          const n = questsOf(b).filter((q) => isDone(q, save)).length;
          return (
            <li key={b.id} class="badge-slot" data-earned={earned}>
              <BadgeMedal id={b.id} earned={earned} size={50} />
              <span class="badge-name">
                <Ruby text={b.name} />
              </span>
              <span class="badge-progress">
                {n} / {questsOf(b).length}
              </span>
            </li>
          );
        })}
      </ul>

      <div class="quest-body">
        <nav class="quest-list" aria-label="クエストの一覧">
          {badges.map((b) => (
            <section key={b.id} class="quest-group">
              <h2 class="quest-group-title">
                <BadgeMedal id={b.id} earned={badgeEarned(b, save)} size={26} />
                <Ruby text={b.name} />
              </h2>
              <ul>
                {questsOf(b).map((q) => {
                  const done = isDone(q, save);
                  return (
                    <li key={q.id}>
                      <a
                        class="quest-row"
                        href={`#/quest/${q.id}`}
                        aria-current={q.id === current.id ? 'true' : undefined}
                        data-done={done}
                      >
                        <span class="quest-check" aria-label={done ? 'できた' : 'まだ'}>
                          {done && (
                            <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
                              <path d="M4 10.5 8.2 14.5 16 5.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
                            </svg>
                          )}
                        </span>
                        <Ruby text={q.title} />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </nav>

        <QuestDetail q={current} save={save} />
      </div>
    </section>
  );
}

function QuestDetail({ q, save }: { q: Quest; save: SaveData }) {
  const done = isDone(q, save);
  const shown = save.hints[q.id] ?? 0;
  const badge = badges.find((b) => b.id === q.badge)!;
  return (
    <article class="quest-detail" key={q.id} aria-live="polite">
      <p class="quest-eyebrow">
        <Ruby text={badge.name} />
      </p>
      <h2 class="quest-title">
        <Ruby text={q.title} />
      </h2>
      {done && (
        <p class="quest-done">
          <Ruby text="できた！" />
        </p>
      )}

      <div class="quest-actions">
        <a class="btn" href={q.go}>
          <Ruby text="やってみる" />
        </a>
        {shown < q.hints.length && (
          <button class="why" onClick={() => revealHint(q.id, shown + 1)}>
            <Ruby text={shown === 0 ? 'ヒントを{見|み}る' : `つぎのヒント（あと${q.hints.length - shown}つ）`} />
          </button>
        )}
      </div>

      {shown > 0 && (
        <ol class="hint-list">
          {q.hints.slice(0, shown).map((h, i) => (
            <li key={i}>
              <Ruby text={h} />
            </li>
          ))}
        </ol>
      )}

      {done ? (
        <div class="learned">
          <h3>
            <Ruby text="わかったこと" />
          </h3>
          <p>
            <Ruby text={q.learned} />
          </p>
        </div>
      ) : (
        <p class="quest-note">
          <Ruby text="{順番|じゅんばん}はないよ。どのクエストからでも、{何回|なんかい}でもためせる。" />
        </p>
      )}
    </article>
  );
}
