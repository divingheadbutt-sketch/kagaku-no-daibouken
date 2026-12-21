// 出典と記録: where the numbers come from, how progress is kept, and the sound switch.
import { Ruby } from '../components/Ruby';
import { SOURCES } from '../data/sources';
import { setSound, useSave } from '../lib/store';
import { play } from '../lib/sound';

export function AboutScreen() {
  const save = useSave();
  const on = save.settings.sound;
  return (
    <div class="about-screen">
      <header class="about-head">
        <h1 class="screen-title">
          <Ruby text="{出|しゅっ}{典|てん}と{記|き}{録|ろく}" />
        </h1>
        <p class="about-lead">
          <Ruby text="このアプリの{数字|すうじ}や{名前|なまえ}は、{世界|せかい}の{科学者|かがくしゃ}が{使|つか}っているデータから{取|と}りこんでいます。{手|て}で{打|う}ちこんだ{数字|すうじ}はありません。" />
        </p>
      </header>

      <section class="about-sources" aria-labelledby="src-h">
        <h2 id="src-h" class="about-h">
          <Ruby text="どこから{来|き}たデータ？" />
        </h2>
        <ul class="source-list">
          {SOURCES.map((s) => (
            <li class="source-row" key={s.what}>
              <p class="source-what">
                <Ruby text={s.what} />
              </p>
              <div class="source-from">
                <p class="source-name">
                  <Ruby text={s.from} />
                </p>
                {s.url && (
                  <a class="source-url" href={s.url} target="_blank" rel="noopener noreferrer">
                    {s.url.replace(/^https:\/\//, '').replace(/\/$/, '')}
                  </a>
                )}
                {s.note && (
                  <p class="source-note">
                    <Ruby text={s.note} />
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
        <p class="about-small">
          <Ruby text="{元素|げんそ}の{分類|ぶんるい}は PubChem に{合|あ}わせています。ポロニウムを「{半金属|はんきんぞく}」とするなど、{教科書|きょうかしょ}と{分|わ}け{方|かた}がちがう{元素|げんそ}もあります。" />
        </p>
      </section>

      <div class="about-cols">
        <section class="about-card" aria-labelledby="save-h">
          <h2 id="save-h" class="about-h">
            <Ruby text="{記録|きろく}のこと" />
          </h2>
          <p>
            <Ruby text="{見|み}つけた{分子|ぶんし}やクエストの{記録|きろく}は、この{端末|たんまつ}の{中|なか}にだけ{保存|ほぞん}されます。アカウントもサーバーもないので、どこにも{送|おく}られません。" />
          </p>
          <p class="about-small">
            <Ruby text="ブラウザの「{履歴|りれき}とデータを{消去|しょうきょ}」をすると、{記録|きろく}も{消|き}えます。" />
          </p>
        </section>

        <section class="about-card" aria-labelledby="sound-h">
          <h2 id="sound-h" class="about-h">
            <Ruby text="{効果音|こうかおん}" />
          </h2>
          <p>
            <Ruby text="{原子|げんし}を{置|お}いたり、つないだりしたときに、{小|ちい}さな{音|おと}が{鳴|な}ります。" />
          </p>
          <button
            type="button"
            class="sound-switch"
            role="switch"
            aria-checked={on}
            onClick={() => {
              setSound(!on);
              if (!on) play('snap');
            }}
          >
            <span class="sound-knob" aria-hidden="true" />
            <Ruby text={on ? '{音|おと}あり' : '{音|おと}なし'} />
          </button>
        </section>
      </div>
    </div>
  );
}
