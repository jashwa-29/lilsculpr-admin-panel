import React, { useState, useEffect, useCallback } from 'react';
import { endpoints } from '../../api/endpoints';
import { Button, Modal } from '../../components/common';

// ─── Constants ──────────────────────────────────────────────────────────────

const CARD_STYLES = [
  { value: 'default', label: 'Default (soft shadow card)' },
  { value: 'modern', label: 'Modern (accent top border)' },
  { value: 'minimal', label: 'Minimal (flat, no shadow)' },
  { value: 'gradient', label: 'Gradient background' },
  { value: 'bordered', label: 'Bordered outline' }
];

const BUTTON_STYLES = [
  { value: 'solid', label: 'Solid' },
  { value: 'outline', label: 'Outline' },
  { value: 'pill', label: 'Pill' }
];

const HOVER_EFFECTS = [
  { value: 'lift', label: 'Lift' },
  { value: 'zoom', label: 'Image Zoom' },
  { value: 'glow', label: 'Glow' },
  { value: 'none', label: 'None' }
];

const BLOCK_TYPES = [
  { value: 'paragraph', label: '📝 Paragraph' },
  { value: 'heading', label: '🔖 Heading' },
  { value: 'list', label: '📋 List' },
  { value: 'quote', label: '❝ Quote' },
  { value: 'image', label: '🖼️ Image' },
  { value: 'divider', label: '➖ Divider' },
  { value: 'key-takeaways', label: '💡 Key Takeaways' },
  { value: 'benefit-grid', label: '🎛️ Benefit Cards Grid' }
];

const emptyBlock = (type = 'paragraph') => ({
  type,
  text: '',
  level: 'h2',
  align: 'left',
  color: '',
  fontSize: '',
  bold: false,
  italic: false,
  items: [],
  itemsText: '',
  ordered: false,
  listStyle: 'dot',
  author: '',
  url: '',
  caption: '',
  rounded: true,
  width: 'full',
  takeawayItemsText: '',
  benefitCards: []
});

const defaultDesign = () => ({
  cardStyle: 'default',
  themeColor: '#9c29b2',
  backgroundColor: '#ffffff',
  textColor: '#2d3748',
  excerptColor: '#6b7280',
  metaColor: '#9c29b2',
  buttonColor: '#9c29b2',
  buttonTextColor: '#ffffff',
  buttonText: 'Read More',
  buttonStyle: 'solid',
  borderRadius: 20,
  cardPadding: 30,
  shadow: true,
  hoverEffect: 'lift',
  imageHeight: 240,
  showImage: true,
  showDate: true,
  showAuthor: true,
  showCategory: true,
  showBadge: false,
  badgeText: 'New',
  badgeColor: '#f59e0b',
  badgeTextColor: '#ffffff'
});

const emptyForm = () => ({
  title: '', slug: '', excerpt: '', coverImage: '',
  author: 'Lil Sculpr Team', authorRole: '', category: '',
  tagsText: '', blocks: [],
  metaTitle: '', metaDescription: '',
  status: 'draft', isFeatured: false, displayOrder: 0,
  design: defaultDesign()
});

// ─── Small helpers ──────────────────────────────────────────────────────────

const slugify = (str) =>
  String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

const Label = ({ children }) => (
  <label className="block text-xs font-bold text-muted uppercase mb-1">{children}</label>
);

// ─── Live card preview (mirrors the public site renderer) ───────────────────

const CardPreview = ({ blog }) => {
  const d = blog.design || defaultDesign();

  const styleMap = {
    default: {},
    modern: { borderTop: `5px solid ${d.themeColor}` },
    minimal: { boxShadow: 'none', border: 'none' },
    gradient: {
      background: `linear-gradient(160deg, ${d.backgroundColor}, ${d.themeColor}22)`
    },
    bordered: {
      boxShadow: 'none',
      border: `2px solid ${d.themeColor}`
    }
  };

  const hoverShadow =
    d.hoverEffect === 'glow'
      ? `0 0 24px ${d.themeColor}66`
      : d.shadow
        ? '0 10px 40px rgba(0,0,0,0.08)'
        : 'none';

  return (
    <div className="rounded-xl overflow-hidden" style={{ maxWidth: 340 }}>
      <div
        className="h-full flex flex-col"
        style={{
          background: d.backgroundColor,
          borderRadius: `${d.borderRadius}px`,
          padding: `${d.cardPadding}px`,
          boxShadow: hoverShadow,
          ...styleMap[d.cardStyle]
        }}
      >
        {d.showBadge && (
          <span
            style={{
              alignSelf: 'flex-start',
              marginBottom: 10,
              padding: '3px 12px',
              borderRadius: 999,
              fontSize: 10,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: 0.6,
              color: d.badgeTextColor,
              background: d.badgeColor
            }}
          >
            {d.badgeText}
          </span>
        )}
        {d.showImage && blog.coverImage && (
          <div
            style={{
              height: Math.min(d.imageHeight, 200),
              borderRadius: Math.max(d.borderRadius - 8, 0),
              backgroundImage: `url('${blog.coverImage}')`,
              backgroundColor: `${d.themeColor}14`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              marginBottom: 16
            }}
          />
        )}
        {(d.showDate || d.showAuthor || d.showCategory) && (
          <div style={{ fontSize: 12, fontWeight: 600, color: d.metaColor, marginBottom: 6 }}>
            {d.showDate && '01 January, 2026'}
            {d.showDate && d.showAuthor && ' • '}
            {d.showAuthor && (blog.author || 'By Admin')}
            {(d.showDate || d.showAuthor) && d.showCategory && ' • '}
            {d.showCategory && blog.category}
          </div>
        )}
        <div
          style={{
            fontSize: 17,
            fontWeight: 700,
            fontFamily: "'Baloo 2', cursive",
            color: d.textColor,
            marginBottom: 8,
            lineHeight: 1.35
          }}
        >
          {blog.title || 'Your Blog Title'}
        </div>
        <p style={{ fontSize: 13.5, color: d.excerptColor, marginBottom: 14, flex: 1 }}>
          {blog.excerpt || 'Short excerpt shown on cards across the website…'}
        </p>
        <span
          style={{
            alignSelf: 'flex-start',
            fontSize: 13,
            fontWeight: 700,
            textDecoration: 'none',
            color:
              d.buttonStyle === 'outline' ? d.buttonColor : d.buttonTextColor,
            background: d.buttonStyle === 'outline' ? 'transparent' : d.buttonColor,
            border: d.buttonStyle === 'outline' ? `2px solid ${d.buttonColor}` : 'none',
            borderRadius: d.buttonStyle === 'pill' ? 999 : 10,
            padding: '7px 18px'
          }}
        >
          {d.buttonText} →
        </span>
      </div>
    </div>
  );
};

// ─── Block editor ───────────────────────────────────────────────────────────

const BlockEditor = ({ block, idx, onChange, onRemove, onMoveUp, onMoveDown, onUploadImage }) => {
  const update = (field, value) => onChange(idx, { ...block, [field]: value });

  const inputCls = "w-full px-3 py-2 border border-border rounded-lg text-sm";
  const selCls = "px-3 py-2 border border-border rounded-lg text-sm bg-white";

  return (
    <div className="border border-border rounded-xl p-3 mb-3 bg-gray-50/60">
      <div className="flex items-center justify-between mb-2">
        <select
          className={selCls}
          value={block.type}
          onChange={(e) => {
            const t = e.target.value;
            onChange(idx, { ...emptyBlock(t) });
          }}
        >
          {BLOCK_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
        <div className="flex gap-1">
          <Button size="sm" variant="outline" onClick={onMoveUp} disabled={idx === 0}>↑</Button>
          <Button size="sm" variant="outline" onClick={onMoveDown}>↓</Button>
          <Button size="sm" variant="danger" onClick={onRemove}>✕</Button>
        </div>
      </div>

      {(block.type === 'paragraph' || block.type === 'heading') && (
        <>
          <textarea
            className={inputCls}
            rows={block.type === 'heading' ? 2 : 4}
            placeholder={block.type === 'heading' ? 'Heading text' : 'Paragraph text…'}
            value={block.text}
            onChange={(e) => update('text', e.target.value)}
          />
          <div className="grid grid-cols-4 gap-2 mt-2">
            {block.type === 'heading' && (
              <select className={selCls} value={block.level} onChange={(e) => update('level', e.target.value)}>
                <option value="h2">H2</option>
                <option value="h3">H3</option>
                <option value="h4">H4</option>
              </select>
            )}
            <select className={selCls} value={block.align} onChange={(e) => update('align', e.target.value)}>
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
              <option value="justify">Justify</option>
            </select>
            <input type="color" className={`${inputCls} h-[38px] p-1`} title="Text colour" value={block.color || '#000000'} onChange={(e) => update('color', e.target.value)} />
            <input type="number" min="10" max="60" className={inputCls} placeholder="Size px" value={block.fontSize || ''} onChange={(e) => update('fontSize', e.target.value)} />
          </div>
          {block.type === 'paragraph' && (
            <div className="flex gap-4 mt-2">
              <label className="flex items-center gap-1 text-xs font-semibold">
                <input type="checkbox" checked={block.bold} onChange={(e) => update('bold', e.target.checked)} /> Bold
              </label>
              <label className="flex items-center gap-1 text-xs font-semibold">
                <input type="checkbox" checked={block.italic} onChange={(e) => update('italic', e.target.checked)} /> Italic
              </label>
            </div>
          )}
        </>
      )}

      {block.type === 'list' && (
        <>
          <textarea
            className={inputCls}
            rows={4}
            placeholder={'List item one\nList item two\nList item three'}
            value={block.itemsText}
            onChange={(e) => update('itemsText', e.target.value)}
          />
          <div className="grid grid-cols-3 gap-2 mt-2">
            <select className={selCls} value={block.listStyle} onChange={(e) => update('listStyle', e.target.value)}>
              <option value="dot">Plain bullets</option>
              <option value="check">Checkmarks (boxed)</option>
              <option value="arrow">Arrows (boxed)</option>
            </select>
            <select className={selCls} value={block.ordered ? 'ordered' : 'unordered'} onChange={(e) => update('ordered', e.target.value === 'ordered')}>
              <option value="unordered">Unordered</option>
              <option value="ordered">Numbered</option>
            </select>
            <input type="color" className={`${inputCls} h-[38px] p-1`} title="Accent colour" value={block.color || '#9c29b2'} onChange={(e) => update('color', e.target.value)} />
          </div>
        </>
      )}

      {block.type === 'quote' && (
        <>
          <textarea className={inputCls} rows={3} placeholder="Quote text…" value={block.text} onChange={(e) => update('text', e.target.value)} />
          <input className={`${inputCls} mt-2`} placeholder="Quote author (optional)" value={block.author} onChange={(e) => update('author', e.target.value)} />
        </>
      )}

      {block.type === 'image' && (
        <>
          <div className="flex items-center gap-2">
            <input
              type="file"
              accept="image/*"
              className="text-sm"
              onChange={(e) => onUploadImage(e, idx)}
            />
            {block.url && <img src={block.url} alt="" className="h-14 rounded border border-border" />}
          </div>
          <input className={`${inputCls} mt-2`} placeholder="Caption (optional)" value={block.caption} onChange={(e) => update('caption', e.target.value)} />
          <div className="grid grid-cols-2 gap-2 mt-2">
            <select className={selCls} value={block.width} onChange={(e) => update('width', e.target.value)}>
              <option value="full">Full width</option>
              <option value="wide">Wide (85%)</option>
              <option value="medium">Medium (65%)</option>
              <option value="small">Small (45%)</option>
            </select>
            <label className="flex items-center gap-2 text-xs font-semibold px-2">
              <input type="checkbox" checked={block.rounded} onChange={(e) => update('rounded', e.target.checked)} /> Rounded corners
            </label>
          </div>
        </>
      )}

      {block.type === 'divider' && (
        <p className="text-xs text-muted">A decorative horizontal divider line.</p>
      )}

      {block.type === 'key-takeaways' && (
        <>
          <p className="text-xs text-muted mb-2">Enter key takeaways, one per line.</p>
          <textarea
            className={inputCls}
            rows={5}
            placeholder={'Improves hand-eye coordination\nBuilds emotional resilience\nProvides stress relief'}
            value={block.takeawayItemsText || (block.takeawayItems || []).join('\n')}
            onChange={(e) => {
              update('takeawayItemsText', e.target.value);
              update('takeawayItems', e.target.value.split('\n').map(s => s.trim()).filter(Boolean));
            }}
          />
        </>
      )}

      {block.type === 'benefit-grid' && (
        <>
          <p className="text-xs text-muted mb-2">Add benefit cards (Icon class, Title, and Text). For icons, use FontAwesome classes like <code>fas fa-check</code>.</p>
          {(block.benefitCards || []).map((card, cIdx) => (
            <div key={cIdx} className="grid grid-cols-12 gap-2 mb-2 p-2 border border-border rounded bg-white">
              <div className="col-span-2">
                <input
                  className={inputCls}
                  placeholder="fas fa-star"
                  value={card.icon}
                  onChange={(e) => {
                    const newCards = [...(block.benefitCards || [])];
                    newCards[cIdx].icon = e.target.value;
                    update('benefitCards', newCards);
                  }}
                />
              </div>
              <div className="col-span-3">
                <input
                  className={inputCls}
                  placeholder="Title"
                  value={card.title}
                  onChange={(e) => {
                    const newCards = [...(block.benefitCards || [])];
                    newCards[cIdx].title = e.target.value;
                    update('benefitCards', newCards);
                  }}
                />
              </div>
              <div className="col-span-6">
                <input
                  className={inputCls}
                  placeholder="Short description text"
                  value={card.text}
                  onChange={(e) => {
                    const newCards = [...(block.benefitCards || [])];
                    newCards[cIdx].text = e.target.value;
                    update('benefitCards', newCards);
                  }}
                />
              </div>
              <div className="col-span-1 flex items-center justify-center">
                <button
                  type="button"
                  className="text-red-500 hover:text-red-700"
                  onClick={() => {
                    const newCards = [...(block.benefitCards || [])];
                    newCards.splice(cIdx, 1);
                    update('benefitCards', newCards);
                  }}
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
          <Button
            size="sm"
            variant="outline"
            className="w-full mt-2"
            onClick={() => {
              const newCards = [...(block.benefitCards || []), { icon: 'fas fa-star', title: '', text: '' }];
              update('benefitCards', newCards);
            }}
          >
            + Add Benefit Card
          </Button>
        </>
      )}
    </div>
  );
};

// ─── Main component ─────────────────────────────────────────────────────────

export const Blogs = () => {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [tab, setTab] = useState('content');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState(emptyForm());

  const loadBlogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await endpoints.blogs.getAllAdmin();
      if (res.success) setBlogs(res.data);
    } catch (err) {
      console.error('Failed to load blogs', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadBlogs(); }, [loadBlogs]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setDesign = (patch) =>
    setForm((f) => ({ ...f, design: { ...f.design, ...patch } }));

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setTab('content');
    setError('');
    setShowModal(true);
  };

  const openEdit = (b) => {
    setEditing(b._id);
    setForm({
      title: b.title || '',
      slug: b.slug || '',
      excerpt: b.excerpt || '',
      coverImage: b.coverImage || '',
      author: b.author || 'Lil Sculpr Team',
      authorRole: b.authorRole || '',
      category: b.category || '',
      tagsText: Array.isArray(b.tags) ? b.tags.join(', ') : '',
      blocks: Array.isArray(b.blocks)
        ? b.blocks.map((bl) => ({
            ...emptyBlock(bl.type), ...bl,
            itemsText: Array.isArray(bl.items) ? bl.items.join('\n') : ''
          }))
        : [],
      metaTitle: b.metaTitle || '',
      metaDescription: b.metaDescription || '',
      status: b.status || 'draft',
      isFeatured: !!b.isFeatured,
      displayOrder: b.displayOrder || 0,
      design: { ...defaultDesign(), ...(b.design || {}) }
    });
    setTab('content');
    setError('');
    setShowModal(true);
  };

  const handleTitleChange = (e) => {
    const title = e.target.value;
    // keep existing slug while editing an old record unless untouched
    setForm((f) => ({
      ...f,
      title,
      slug: editing && f.slug ? f.slug : slugify(title)
    }));
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await endpoints.blogs.uploadImage(fd);
      if (res.success) set({ coverImage: res.data.imageUrl });
      else console.error('Image upload failed:', res.message || res.error);
    } catch (err) {
      console.error('Image upload failed', err);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleBlockImageUpload = async (e, blockIdx) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await endpoints.blogs.uploadImage(fd);
      if (res.success) {
        setForm((f) => ({
          ...f,
          blocks: f.blocks.map((b, i) =>
            i === blockIdx ? { ...b, url: res.data.imageUrl } : b
          )
        }));
      }
    } catch (err) {
      console.error('Image upload failed', err);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const updateBlock = (idx, patch) =>
    setForm((f) => ({
      ...f,
      blocks: f.blocks.map((b, i) => (i === idx ? patch : b))
    }));

  const moveBlock = (idx, dir) =>
    setForm((f) => {
      const blocks = [...f.blocks];
      const j = idx + dir;
      if (j < 0 || j >= blocks.length) return f;
      [blocks[idx], blocks[j]] = [blocks[j], blocks[idx]];
      return { ...f, blocks };
    });

  const handleSave = async () => {
    if (saving) return;
    if (!form.title.trim()) {
      setError('Title is required');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const data = {
        title: form.title.trim(),
        slug: form.slug || slugify(form.title),
        excerpt: form.excerpt.trim(),
        coverImage: form.coverImage,
        author: form.author.trim() || 'Lil Sculpr Team',
        authorRole: form.authorRole.trim(),
        category: form.category.trim(),
        tags: form.tagsText.split(',').map((t) => t.trim()).filter(Boolean),
        blocks: form.blocks.map((b) => {
          const clean = { ...b };
          delete clean.itemsText;
          if (clean.type === 'list') {
            clean.items = (b.itemsText || '').split('\n').map((s) => s.trim()).filter(Boolean);
          } else {
            delete clean.items;
          }
          if (typeof clean.fontSize === 'string') {
            clean.fontSize = Number(clean.fontSize) || undefined;
          }
          return clean;
        }),
        metaTitle: form.metaTitle,
        metaDescription: form.metaDescription,
        status: form.status,
        isFeatured: form.isFeatured,
        displayOrder: Number(form.displayOrder) || 0,
        design: form.design
      };
      if (editing) {
        await endpoints.blogs.update(editing, data);
      } else {
        await endpoints.blogs.create(data);
      }
      setShowModal(false);
      loadBlogs();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Save failed');
      console.error('Save failed', err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (busyId) return;
    if (!window.confirm('Delete this blog? This also removes its detail page from the live site.')) return;
    setBusyId(id);
    try {
      await endpoints.blogs.delete(id);
      loadBlogs();
    } catch (err) {
      console.error('Delete failed', err);
    } finally {
      setBusyId(null);
    }
  };

  const togglePublish = async (b) => {
    if (busyId) return;
    setBusyId(b._id);
    try {
      await endpoints.blogs.update(b._id, {
        status: b.status === 'published' ? 'draft' : 'published'
      });
      loadBlogs();
    } catch (err) {
      console.error('Status change failed', err);
    } finally {
      setBusyId(null);
    }
  };

  const toggleFeatured = async (b) => {
    if (busyId) return;
    setBusyId(b._id);
    try {
      await endpoints.blogs.update(b._id, { isFeatured: !b.isFeatured });
      loadBlogs();
    } catch (err) {
      console.error('Featured change failed', err);
    } finally {
      setBusyId(null);
    }
  };

  const tabs = [
    { id: 'content', label: '📄 Content' },
    { id: 'design', label: '🎨 Design' },
    { id: 'seo', label: '🔍 SEO & Publish' }
  ];

  const inputCls = "w-full px-3 py-2 border border-border rounded-lg text-sm";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="font-nunito font-extrabold">Manage Blogs</h3>
        <Button variant="primary" onClick={openCreate}>+ New Blog</Button>
      </div>

      {loading ? (
        <div className="text-center py-8 text-muted flex items-center justify-center gap-2">
          <span className="w-5 h-5 border-2 border-violet-200 border-t-violet-500 rounded-full animate-spin" />
          Loading blogs...
        </div>
      ) : blogs.length === 0 ? (
        <div className="card p-6 text-center text-muted">No blogs found. Create your first post!</div>
      ) : (
        <div className="grid gap-4">
          {blogs.map((b) => (
            <div key={b._id} className="card p-4 flex items-center gap-4">
              {b.coverImage && (
                <img src={b.coverImage} alt="" className="h-14 w-20 object-cover rounded-lg border border-border flex-shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <div className="font-bold text-sm truncate">{b.title}</div>
                <div className="text-xs text-muted truncate">
                  /{b.pageUrl || `${b.slug}.html`} · {b.category || 'Uncategorised'} · {new Date(b.createdAt).toLocaleDateString('en-IN')}
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap justify-end">
                <button
                  onClick={() => togglePublish(b)}
                  disabled={!!busyId}
                  className={`px-2 py-1 text-xs font-bold rounded-full border-0 cursor-pointer ${
                    b.status === 'published' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                  }`}
                  title={b.status === 'published' ? 'Click to unpublish' : 'Click to publish'}
                >
                  {b.status === 'published' ? 'Published' : 'Draft'}
                </button>
                <button
                  onClick={() => toggleFeatured(b)}
                  disabled={!!busyId}
                  className={`px-2 py-1 text-xs font-bold rounded-full border-0 cursor-pointer ${
                    b.isFeatured ? 'bg-violet-100 text-violet-700' : 'bg-gray-100 text-gray-500'
                  }`}
                  title="Featured posts appear first on the homepage"
                >
                  ★ Featured
                </button>
                <Button size="sm" variant="outline" onClick={() => openEdit(b)} disabled={!!busyId}>Edit</Button>
                <Button size="sm" variant="danger" onClick={() => handleDelete(b._id)} disabled={!!busyId}>
                  {busyId === b._id ? '…' : 'Del'}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editing ? 'Edit Blog' : 'New Blog'}
        subtitle="Design every element of the card & article"
        maxWidth="max-w-4xl"
        footer={
          <div className="flex justify-between items-center w-full">
            {error && <span className="text-xs text-red-500 font-semibold">{error}</span>}
            <div className="flex justify-end gap-2 ml-auto">
              <Button variant="outline" onClick={() => setShowModal(false)} disabled={saving}>Cancel</Button>
              <Button variant="primary" onClick={handleSave} disabled={saving}>
                {saving ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    {editing ? 'Updating…' : 'Creating…'}
                  </span>
                ) : (editing ? 'Update' : 'Create')}
              </Button>
            </div>
          </div>
        }
      >
        {/* Tabs */}
        <div className="flex gap-2 mb-5 border-b border-border pb-3">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors ${
                tab === t.id ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600 hover:bg-indigo-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* ── CONTENT TAB ── */}
        {tab === 'content' && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Title *</Label>
              <input className={inputCls} value={form.title} onChange={handleTitleChange} />
            </div>
            <div>
              <Label>Slug (page URL)</Label>
              <input
                className={inputCls}
                value={form.slug}
                onChange={(e) => set({ slug: slugify(e.target.value) })}
              />
              <p className="text-[10px] text-muted mt-1">{form.slug || 'slug'}.html — uploaded to the live site when published.</p>
            </div>
            <div className="col-span-2">
              <Label>Excerpt (short summary shown on cards)</Label>
              <textarea className={inputCls} rows="2" value={form.excerpt} onChange={(e) => set({ excerpt: e.target.value })} />
            </div>
            <div>
              <Label>Author Name</Label>
              <input className={inputCls} value={form.author} onChange={(e) => set({ author: e.target.value })} />
            </div>
            <div>
              <Label>Author Role</Label>
              <input className={inputCls} placeholder="e.g. Lead Clay Mentor" value={form.authorRole} onChange={(e) => set({ authorRole: e.target.value })} />
            </div>
            <div>
              <Label>Category</Label>
              <input className={inputCls} placeholder="e.g. Clay Art" value={form.category} onChange={(e) => set({ category: e.target.value })} />
            </div>
            <div>
              <Label>Tags (comma separated)</Label>
              <input className={inputCls} placeholder="Kids, Creativity, Learning" value={form.tagsText} onChange={(e) => set({ tagsText: e.target.value })} />
            </div>
            <div className="col-span-2">
              <Label>Cover Image</Label>
              <div className="flex items-center gap-3">
                <input type="file" accept="image/*" className="text-sm" onChange={handleCoverUpload} disabled={uploading} />
                <Button size="sm" variant="outline" onClick={() => set({ coverImage: '' })} disabled={uploading}>Remove</Button>
              </div>
              {uploading && (
                <p className="text-xs text-muted mt-2 flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-violet-200 border-t-violet-500 rounded-full animate-spin" />
                  Uploading image...
                </p>
              )}
              {form.coverImage && (
                <img src={form.coverImage} alt="Cover preview" className="mt-3 h-40 w-full max-w-md object-cover rounded-lg border border-border" />
              )}
              <p className="text-[10px] text-muted mt-1">Stored in the backend uploads folder and served via API.</p>
            </div>

            {/* Blocks */}
            <div className="col-span-2 mt-2">
              <Label>Article Content (blocks)</Label>
              <p className="text-[11px] text-muted mb-2">Build the article from styled blocks — paragraphs, headings, lists, quotes, images & dividers.</p>

              {form.blocks.length === 0 && (
                <div className="border border-dashed border-border rounded-xl p-6 text-center text-muted text-sm">
                  No content yet. Add your first block below.
                </div>
              )}

              {form.blocks.map((b, idx) => (
                <BlockEditor
                  key={idx}
                  block={b}
                  idx={idx}
                  onChange={updateBlock}
                  onRemove={() =>
                    setForm((f) => ({ ...f, blocks: f.blocks.filter((_, i) => i !== idx) }))
                  }
                  onMoveUp={() => moveBlock(idx, -1)}
                  onMoveDown={() => moveBlock(idx, 1)}
                  onUploadImage={handleBlockImageUpload}
                />
              ))}

              <div className="flex flex-wrap gap-2">
                {BLOCK_TYPES.map((t) => (
                  <Button
                    key={t.value}
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setForm((f) => ({ ...f, blocks: [...f.blocks, emptyBlock(t.value)] }))
                    }
                  >
                    + {t.label}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── DESIGN TAB ── */}
        {tab === 'design' && (
          <div className="grid grid-cols-3 gap-6">
            {/* Controls */}
            <div className="col-span-2 space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Card Style</Label>
                  <select
                    className={inputCls}
                    value={form.design.cardStyle}
                    onChange={(e) => setDesign({ cardStyle: e.target.value })}
                  >
                    {CARD_STYLES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
                <div>
                  <Label>Hover Effect</Label>
                  <select
                    className={inputCls}
                    value={form.design.hoverEffect}
                    onChange={(e) => setDesign({ hoverEffect: e.target.value })}
                  >
                    {HOVER_EFFECTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
              </div>

              <fieldset className="border border-border rounded-xl p-4">
                <legend className="text-xs font-bold text-muted uppercase px-2">Colours</legend>
                <div className="grid grid-cols-3 gap-4">
                  <div><Label>Theme / Accent</Label><input type="color" className={`${inputCls} h-10 p-1`} value={form.design.themeColor} onChange={(e) => setDesign({ themeColor: e.target.value })} /></div>
                  <div><Label>Card Background</Label><input type="color" className={`${inputCls} h-10 p-1`} value={form.design.backgroundColor} onChange={(e) => setDesign({ backgroundColor: e.target.value })} /></div>
                  <div><Label>Title Text</Label><input type="color" className={`${inputCls} h-10 p-1`} value={form.design.textColor} onChange={(e) => setDesign({ textColor: e.target.value })} /></div>
                  <div><Label>Excerpt Text</Label><input type="color" className={`${inputCls} h-10 p-1`} value={form.design.excerptColor} onChange={(e) => setDesign({ excerptColor: e.target.value })} /></div>
                  <div><Label>Meta (date/category)</Label><input type="color" className={`${inputCls} h-10 p-1`} value={form.design.metaColor} onChange={(e) => setDesign({ metaColor: e.target.value })} /></div>
                </div>
              </fieldset>

              <fieldset className="border border-border rounded-xl p-4">
                <legend className="text-xs font-bold text-muted uppercase px-2">Read More Button</legend>
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Button Text</Label><input className={inputCls} value={form.design.buttonText} onChange={(e) => setDesign({ buttonText: e.target.value })} /></div>
                  <div><Label>Button Style</Label>
                    <select className={inputCls} value={form.design.buttonStyle} onChange={(e) => setDesign({ buttonStyle: e.target.value })}>
                      {BUTTON_STYLES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </div>
                  <div><Label>Button Colour</Label><input type="color" className={`${inputCls} h-10 p-1`} value={form.design.buttonColor} onChange={(e) => setDesign({ buttonColor: e.target.value })} /></div>
                  <div><Label>Button Text Colour</Label><input type="color" className={`${inputCls} h-10 p-1`} value={form.design.buttonTextColor} onChange={(e) => setDesign({ buttonTextColor: e.target.value })} /></div>
                </div>
              </fieldset>

              <fieldset className="border border-border rounded-xl p-4">
                <legend className="text-xs font-bold text-muted uppercase px-2">Layout & Shape</legend>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label>Border Radius ({form.design.borderRadius}px)</Label>
                    <input type="range" min="0" max="40" className="w-full accent-violet-600" value={form.design.borderRadius} onChange={(e) => setDesign({ borderRadius: Number(e.target.value) })} />
                  </div>
                  <div>
                    <Label>Card Padding ({form.design.cardPadding}px)</Label>
                    <input type="range" min="10" max="50" className="w-full accent-violet-600" value={form.design.cardPadding} onChange={(e) => setDesign({ cardPadding: Number(e.target.value) })} />
                  </div>
                  <div>
                    <Label>Image Height ({form.design.imageHeight}px)</Label>
                    <input type="range" min="120" max="400" className="w-full accent-violet-600" value={form.design.imageHeight} onChange={(e) => setDesign({ imageHeight: Number(e.target.value) })} />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-sm font-semibold mt-3">
                  <input type="checkbox" checked={form.design.shadow} onChange={(e) => setDesign({ shadow: e.target.checked })} />
                  Show card shadow
                </label>
              </fieldset>

              <fieldset className="border border-border rounded-xl p-4">
                <legend className="text-xs font-bold text-muted uppercase px-2">Card Elements</legend>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                  <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={form.design.showImage} onChange={(e) => setDesign({ showImage: e.target.checked })} /> Show cover image</label>
                  <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={form.design.showDate} onChange={(e) => setDesign({ showDate: e.target.checked })} /> Show date</label>
                  <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={form.design.showAuthor} onChange={(e) => setDesign({ showAuthor: e.target.checked })} /> Show author</label>
                  <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={form.design.showCategory} onChange={(e) => setDesign({ showCategory: e.target.checked })} /> Show category</label>
                  <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={form.design.showBadge} onChange={(e) => setDesign({ showBadge: e.target.checked })} /> Show badge</label>
                </div>
                {form.design.showBadge && (
                  <div className="grid grid-cols-3 gap-4 mt-3">
                    <div><Label>Badge Text</Label><input className={inputCls} value={form.design.badgeText} onChange={(e) => setDesign({ badgeText: e.target.value })} /></div>
                    <div><Label>Badge Colour</Label><input type="color" className={`${inputCls} h-10 p-1`} value={form.design.badgeColor} onChange={(e) => setDesign({ badgeColor: e.target.value })} /></div>
                    <div><Label>Badge Text Colour</Label><input type="color" className={`${inputCls} h-10 p-1`} value={form.design.badgeTextColor} onChange={(e) => setDesign({ badgeTextColor: e.target.value })} /></div>
                  </div>
                )}
              </fieldset>
            </div>

            {/* Live Preview */}
            <div>
              <Label>Live Preview</Label>
              <div className="sticky top-4 bg-gray-50 rounded-xl p-4 border border-border">
                <CardPreview blog={form} />
                <p className="text-[10px] text-muted mt-3 text-center">
                  Exactly how this post's card will look on blog.html &amp; index.html
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ── SEO & PUBLISH TAB ── */}
        {tab === 'seo' && (
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Label>Meta Title (SEO)</Label>
              <input className={inputCls} placeholder={form.title ? `${form.title} | Lil Sculpr` : ''} value={form.metaTitle} onChange={(e) => set({ metaTitle: e.target.value })} />
            </div>
            <div className="col-span-2">
              <Label>Meta Description (SEO)</Label>
              <textarea className={inputCls} rows="2" value={form.metaDescription} onChange={(e) => set({ metaDescription: e.target.value })} />
            </div>
            <div>
              <Label>Status</Label>
              <select className={inputCls} value={form.status} onChange={(e) => set({ status: e.target.value })}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
              <p className="text-[10px] text-muted mt-1">
                Publishing generates the HTML page and uploads it to the live site.
              </p>
            </div>
            <div>
              <Label>Display Order</Label>
              <input type="number" className={inputCls} value={form.displayOrder} onChange={(e) => set({ displayOrder: e.target.value })} />
            </div>
            <div className="col-span-2">
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={form.isFeatured} onChange={(e) => set({ isFeatured: e.target.checked })} />
                ★ Featured — appears first on the homepage blog section
              </label>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
