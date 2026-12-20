import { Ruby } from '../components/Ruby';

export function Placeholder({ title }: { title: string }) {
  return (
    <section class="placeholder">
      <h1 class="screen-title">
        <Ruby text={title} />
      </h1>
      <p>
        <Ruby text="この{画面|がめん}はいま{作|つく}っているところ。まずは{周期表|しゅうきひょう}で{元素|げんそ}をさがしてみよう。" />
      </p>
      <a class="btn" href="#/table">
        <Ruby text="{周期表|しゅうきひょう}へ" />
      </a>
    </section>
  );
}
