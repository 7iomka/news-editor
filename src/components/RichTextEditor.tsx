import { useEffect, useRef, useState } from 'react';
import Quill from 'quill';
import { EditorView, basicSetup } from 'codemirror';
import { html as codeMirrorHtml } from '@codemirror/lang-html';
import { oneDark } from '@codemirror/theme-one-dark';

interface RichTextEditorProps {
  initialValue?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  className?: string;
}

const QUILL_FORMATS = [
  'header',
  'bold',
  'italic',
  'underline',
  'strike',
  'list',
  'indent',
  'blockquote',
  'link',
];

// Custom icon for source mode switch
const SOURCE_ICON = `
  <svg viewBox="0 0 18 18">
    <polyline class="ql-stroke" points="5 7 2 9 5 11"></polyline>
    <polyline class="ql-stroke" points="13 7 16 9 13 11"></polyline>
  </svg>
`;

export default function RichTextEditor({
  initialValue = '',
  onChange,
  placeholder = 'Write something...',
  className,
}: RichTextEditorProps) {
  const quillRef = useRef<HTMLDivElement>(null);
  const cmRef = useRef<HTMLDivElement>(null);
  const quillInstance = useRef<Quill | null>(null);
  const cmInstance = useRef<EditorView | null>(null);
  const [sourceMode, setSourceMode] = useState(false);
  const isSettingValue = useRef(false);

  // Initialize Quill
  useEffect(() => {
    if (!quillRef.current || quillInstance.current) return;

    // Register custom source icon
    const icons = Quill.import('ui/icons') as any;
    icons['source'] = SOURCE_ICON;

    const quill = new Quill(quillRef.current, {
      theme: 'snow',
      placeholder,
      formats: QUILL_FORMATS,
      modules: {
        toolbar: {
          container: [
            [{ header: [2, 3, false] }],
            ['bold', 'italic', 'underline', 'strike'],
            [{ list: 'ordered' }, { list: 'bullet' }],
            [{ indent: '-1' }, { indent: '+1' }],
            ['blockquote'],
            ['link'],
            ['clean'],
            ['source'],
          ],
          handlers: {
            source: function() {
              setSourceMode((prev) => !prev);
            },
          },
        },
        keyboard: {
          bindings: {
            autoLinkOnSpace: {
              key: ' ',
              collapsed: true,
              handler: function(range: any) {
                return autoLinkLastUrl(this.quill, range);
              },
            },
            autoLinkOnEnter: {
              key: 13,
              collapsed: true,
              handler: function(range: any) {
                autoLinkLastUrl(this.quill, range);
                return true;
              },
            },
          },
        },
      },
    });

    if (initialValue) {
      isSettingValue.current = true;
      quill.clipboard.dangerouslyPasteHTML(initialValue, 'silent');
      isSettingValue.current = false;
    }

    quill.on('text-change', (delta, oldDelta, source) => {
      if (source === 'user' || !isSettingValue.current) {
        const html = normalizeEditorHtml(quill.root.innerHTML);
        onChange?.(html);
      }
    });

    // Handle Paste sanitization
    quill.root.addEventListener('paste', (event) => {
      const clipboard = event.clipboardData;
      if (!clipboard) return;

      const html = clipboard.getData('text/html');
      const plainText = clipboard.getData('text/plain');

      if (!html && !plainText) return;

      event.preventDefault();

      const selection = quill.getSelection(true);
      const index = selection ? selection.index : quill.getLength();
      const length = selection ? selection.length : 0;

      if (length > 0) {
        quill.deleteText(index, length, 'user');
      }

      if (html) {
        quill.clipboard.dangerouslyPasteHTML(index, sanitizePastedHtml(html), 'user');
      } else {
        quill.insertText(index, plainText, 'user');
      }
    });

    quillInstance.current = quill;

    return () => {
      // Cleanup if needed manually? Quill doesn't have a destroy, usually clearing refs is enough
      // in React strictly but we should be careful about double init
    };
  }, []);

  // Update editor value if initialValue changes (for multi-task/multi-language switching)
  useEffect(() => {
    if (quillInstance.current && !isSettingValue.current) {
      const currentVal = normalizeEditorHtml(quillInstance.current.root.innerHTML);
      if (currentVal !== initialValue) {
        isSettingValue.current = true;
        quillInstance.current.setContents([], 'silent');
        quillInstance.current.clipboard.dangerouslyPasteHTML(initialValue || '', 'silent');
        isSettingValue.current = false;
      }
    }

    if (cmInstance.current) {
      const currentCmVal = cmInstance.current.state.doc.toString();
      if (currentCmVal !== initialValue) {
        const transaction = cmInstance.current.state.update({
          changes: { from: 0, to: currentCmVal.length, insert: initialValue || '' }
        });
        cmInstance.current.dispatch(transaction);
      }
    }
  }, [initialValue]);

  // Initialize CodeMirror
  useEffect(() => {
    if (!cmRef.current || cmInstance.current) return;

    const cm = new EditorView({
      doc: initialValue,
      extensions: [
        basicSetup,
        codeMirrorHtml(),
        oneDark,
        EditorView.lineWrapping,
        EditorView.updateListener.of((update) => {
          if (update.docChanged && sourceMode) {
            const val = update.state.doc.toString();
            onChange?.(val);
          }
        }),
      ],
      parent: cmRef.current,
    });

    cmInstance.current = cm;

    return () => {
      cm.destroy();
      cmInstance.current = null;
    };
  }, []);

  // Handle Source Mode toggle (Syncing)
  useEffect(() => {
    const quill = quillInstance.current;
    const cm = cmInstance.current;
    const toolbar = quillRef.current?.parentElement?.querySelector('.ql-toolbar');
    const sourceButton = toolbar?.querySelector('.ql-source');

    if (!quill || !cm) return;

    if (sourceMode) {
      // Switch TO Source Mode
      const html = normalizeEditorHtml(quill.root.innerHTML);
      cm.dispatch({
        changes: {
          from: 0,
          to: cm.state.doc.length,
          insert: html,
        },
      });
      sourceButton?.classList.add('ql-active');
    } else {
      // Switch BACK to Rich Text
      const sourceHtml = cleanEditorHtml(cm.state.doc.toString());
      quill.setContents([], 'silent');
      quill.clipboard.dangerouslyPasteHTML(sourceHtml, 'silent');
      sourceButton?.classList.remove('ql-active');
      onChange?.(sourceHtml);
    }
  }, [sourceMode]);

  return (
    <div className={`editor-shell ${className || ''}`}>
      <div 
        ref={quillRef} 
        style={{ display: sourceMode ? 'none' : 'flex' }}
      />
      <div 
        ref={cmRef} 
        className="source-editor-container"
        style={{ display: sourceMode ? 'flex' : 'none' }}
      />
    </div>
  );
}

// --- Helpers ---

function normalizeEditorHtml(html: string) {
  const cleanedHtml = cleanEditorHtml(html);
  if (
    cleanedHtml === '' ||
    cleanedHtml === '<p><br></p>' ||
    cleanedHtml === '<p></p>'
  ) {
    return '';
  }
  return cleanedHtml;
}

function cleanEditorHtml(html: string) {
  if (typeof document === 'undefined') return html;
  const template = document.createElement('template');
  template.innerHTML = html.trim();

  template.content.querySelectorAll('script, style, iframe, object, embed').forEach((el) => {
    el.remove();
  });

  template.content.querySelectorAll('*').forEach((el) => {
    [...el.attributes].forEach((attr) => {
      const name = attr.name.toLowerCase();
      const value = attr.value;

      if (name.startsWith('on')) {
        el.removeAttribute(attr.name);
        return;
      }

      if (['href', 'src'].includes(name) && /^\s*javascript:/i.test(value)) {
        el.removeAttribute(attr.name);
      }
    });
  });

  return template.innerHTML.trim();
}

function sanitizePastedHtml(html: string) {
  if (typeof document === 'undefined') return html;
  const template = document.createElement('template');
  template.innerHTML = html;

  template.content.querySelectorAll('script, style, iframe, object, embed, meta, link').forEach((el) => {
    el.remove();
  });

  template.content.querySelectorAll('*').forEach((el) => {
    [...el.attributes].forEach((attr) => {
      const name = attr.name.toLowerCase();
      const value = attr.value;

      if (
        name.startsWith('on') ||
        name === 'style' ||
        name === 'class' ||
        name === 'id'
      ) {
        el.removeAttribute(attr.name);
        return;
      }

      if (['href', 'src'].includes(name) && /^\s*javascript:/i.test(value)) {
        el.removeAttribute(attr.name);
      }
    });
  });

  return template.innerHTML.trim();
}

function autoLinkLastUrl(quill: Quill, range: any) {
  const textBeforeCursor = quill.getText(0, range.index);
  const match = textBeforeCursor.match(/(https?:\/\/[^\s]+|www\.[^\s]+)$/i);

  if (!match) {
    return true;
  }

  const rawUrl = match[0];
  const url = rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`;
  const startIndex = range.index - rawUrl.length;

  quill.formatText(startIndex, rawUrl.length, 'link', url, 'user');
  return true;
}
