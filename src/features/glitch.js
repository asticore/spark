/* glitch — RGB-split glitch text. <h1 class="spark-glitch" data-spark-trigger="hover">Signal lost</h1>
   Copies the text into data-spark-text (shown by ::before/::after). trigger: always | hover. */
import { motionOK } from '../core.js';
import { setAttr, relative } from './_dom.js';

export default {
  name: 'glitch',
  selector: '.spark-glitch',
  defaults: { trigger: 'always', text: '' },
  init(el, o) {
    const undo = setAttr(el, 'data-spark-text', o.text || (el.textContent || '').replace(/\s+/g, ' ').trim());
    const unpin = relative(el);
    if (motionOK()) el.classList.add('spark-glitch-on');
    return () => {
      el.classList.remove('spark-glitch-on');
      unpin();
      undo();
    };
  },
};
