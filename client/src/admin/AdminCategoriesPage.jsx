import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiPlus, FiFolder, FiTrash2, FiEdit2, FiCheck, FiX, FiSliders } from 'react-icons/fi';
import toast from 'react-hot-toast';
import adminService from '../services/adminService';
import bannerService from '../services/bannerService';
import ImageUploadBox from '../components/Common/ImageUploadBox';

const EMPTY_FORM = {
  id: null,
  name: '',
  slug: '',
  description: '',
  image_url: '',
  sort_order: 0,
  is_active: true,
};

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const [expandedCatId, setExpandedCatId] = useState(null);
  const [newSubName, setNewSubName] = useState('');
  const [editingSub, setEditingSub] = useState(null);
  const [subSaving, setSubSaving] = useState(false);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const res = await adminService.getCategories();
      if (res.status === 'success') {
        setCategories(res.data || []);
      }
    } catch {
      toast.error('Could not load categories.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const openCreateModal = () => {
    setForm({ ...EMPTY_FORM, sort_order: categories.length + 1 });
    setShowModal(true);
  };

  const openEditModal = (cat) => {
    setForm({
      id: cat.id,
      name: cat.name || '',
      slug: cat.slug || '',
      description: cat.description || '',
      image_url: cat.image_url || '',
      sort_order: cat.sort_order ?? 0,
      is_active: cat.is_active !== false,
    });
    setShowModal(true);
  };

  const handleNameChange = (e) => {
    const name = e.target.value;
    setForm((prev) => ({
      ...prev,
      name,
      slug: prev.id
        ? prev.slug
        : name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, ''),
    }));
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    setSubmitting(true);
    try {
      if (form.id) {
        const res = await adminService.updateCategory(form.id, {
          name: form.name.trim(),
          slug: form.slug.trim(),
          description: form.description,
          image_url: form.image_url || null,
          sort_order: Number(form.sort_order) || 0,
          is_active: Boolean(form.is_active),
        });
        if (res.status === 'success') {
          toast.success('Category updated successfully!');
          setShowModal(false);
          setForm(EMPTY_FORM);
          fetchCategories();
          bannerService
            .getBanners()
            .then((fresh) => {
              if (fresh) {
                window.dispatchEvent(new CustomEvent('banners-updated', { detail: fresh }));
              }
            })
            .catch(() => {});
        }
      } else {
        const res = await adminService.createCategory({
          name: form.name.trim(),
          slug: form.slug.trim(),
          description: form.description,
          image_url: form.image_url || null,
          sort_order: Number(form.sort_order) || 0,
          is_active: Boolean(form.is_active),
        });
        if (res.status === 'success') {
          toast.success('Category created successfully!');
          setShowModal(false);
          setForm(EMPTY_FORM);
          fetchCategories();
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save category.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete category "${name}"? This action cannot be undone.`)) return;
    try {
      const res = await adminService.deleteCategory(id);
      if (res.status === 'success') {
        toast.success('Category deleted.');
        setCategories((prev) => prev.filter((c) => c.id !== id));
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete category containing products.');
    }
  };

  const handleAddSubcategory = async (e, categoryId) => {
    e.preventDefault();
    if (!newSubName.trim()) return;
    setSubSaving(true);
    try {
      const res = await adminService.createSubcategory({
        category_id: categoryId,
        name: newSubName.trim(),
      });
      if (res.status === 'success') {
        toast.success('Subcategory added.');
        setNewSubName('');
        fetchCategories();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add subcategory.');
    } finally {
      setSubSaving(false);
    }
  };

  const handleSaveSubEdit = async () => {
    if (!editingSub?.name?.trim()) return;
    setSubSaving(true);
    try {
      const res = await adminService.updateSubcategory(editingSub.id, {
        name: editingSub.name.trim(),
        slug: editingSub.slug?.trim(),
        is_active: editingSub.is_active !== false,
      });
      if (res.status === 'success') {
        toast.success('Subcategory updated.');
        setEditingSub(null);
        fetchCategories();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update subcategory.');
    } finally {
      setSubSaving(false);
    }
  };

  const handleDeleteSub = async (subId, subName) => {
    if (!window.confirm(`Delete subcategory "${subName}"?`)) return;
    try {
      await adminService.deleteSubcategory(subId);
      toast.success('Subcategory deleted.');
      fetchCategories();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete subcategory.');
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8DFD0] pb-5">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#8B7355]">
            Taxonomy
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-[#1A1A1A] tracking-tight">
            Manage Categories &amp; Subcategories
          </h1>
          <p className="text-xs text-[#777] mt-1">
            Edit categories, images, display order, visibility, and subcategories.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/admin/banners?tab=top-categories"
            className="flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-[#FAF7F2] text-[#1A1A1A] border border-[#E8DFD0] text-xs font-bold rounded-xl uppercase tracking-wider transition-colors shadow-xs"
          >
            <FiSliders className="w-4 h-4 text-[#8B7355]" /> Homepage Shop By Category
          </Link>
          <button
            type="button"
            onClick={openCreateModal}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#1A1A1A] hover:bg-[#8B7355] text-white text-xs font-bold rounded-xl uppercase tracking-wider transition-colors shadow-sm cursor-pointer"
          >
            <FiPlus className="w-4 h-4" /> Add Category
          </button>
        </div>
      </div>

      {/* Add / Edit Category Modal */}
      {showModal && (
        <form onSubmit={handleSaveCategory} className="bg-white border border-[#E8DFD0] rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-[#F5EFE3]">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#1A1A1A]">
              {form.id ? `Edit Category #${form.id}` : 'New Optical Category'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setShowModal(false);
                setForm(EMPTY_FORM);
              }}
              className="text-xs text-[#888] hover:text-[#1A1A1A]"
            >
              <FiX className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#555] mb-1">Category Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={handleNameChange}
                placeholder="e.g. Computer Eyewear"
                className="w-full text-xs p-3 rounded-xl border border-[#E8DFD0] bg-[#FAF7F2]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#555] mb-1">URL Slug</label>
              <input
                type="text"
                required
                value={form.slug}
                onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
                placeholder="computer-eyewear"
                className="w-full text-xs p-3 rounded-xl border border-[#E8DFD0] bg-[#FAF7F2] font-mono"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#555] mb-1">Sort Order</label>
                <input
                  type="number"
                  value={form.sort_order}
                  onChange={(e) => setForm((prev) => ({ ...prev, sort_order: e.target.value }))}
                  className="w-full text-xs p-3 rounded-xl border border-[#E8DFD0] bg-[#FAF7F2]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#555] mb-1">Status</label>
                <select
                  value={form.is_active ? 'active' : 'inactive'}
                  onChange={(e) => setForm((prev) => ({ ...prev, is_active: e.target.value === 'active' }))}
                  className="w-full text-xs p-3 rounded-xl border border-[#E8DFD0] bg-[#FAF7F2]"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Hidden</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#555] mb-1">Description</label>
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Brief description for catalog filters"
              className="w-full text-xs p-3 rounded-xl border border-[#E8DFD0] bg-[#FAF7F2]"
            />
          </div>

          <ImageUploadBox
            value={form.image_url}
            onChange={(url) => setForm((prev) => ({ ...prev, image_url: url }))}
            label="Category Thumbnail Image (Optional)"
            helpText="Upload or paste an image URL for this category."
            aspectRatio="square"
            maxWidth={800}
            maxHeight={800}
          />

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setShowModal(false);
                setForm(EMPTY_FORM);
              }}
              className="px-4 py-2 bg-white border border-[#E8DFD0] text-xs font-bold rounded-xl cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2 bg-[#1A1A1A] hover:bg-[#8B7355] text-white text-xs font-bold rounded-xl uppercase tracking-wider disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Saving...' : (form.id ? 'Update Category' : 'Save Category')}
            </button>
          </div>
        </form>
      )}

      {/* Table */}
      <div className="bg-white border border-[#E8DFD0] rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF7F2] text-[#777] font-bold uppercase text-[10px]">
              <tr>
                <th className="p-4">ID / Order</th>
                <th className="p-4">Category</th>
                <th className="p-4">Slug</th>
                <th className="p-4">Subcategories</th>
                <th className="p-4">Products</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FAF7F2]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-[#888]">
                    Loading categories...
                  </td>
                </tr>
              ) : categories.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-[#888]">
                    No categories found.
                  </td>
                </tr>
              ) : (
                categories.map((c) => {
                  const isExpanded = expandedCatId === c.id;
                  return (
                    <React.Fragment key={c.id}>
                      <tr className="hover:bg-[#FAF7F2]/60">
                        <td className="p-4 text-[#777] font-mono text-[11px]">
                          #{c.id} <span className="text-[10px] text-[#999]">({c.sort_order ?? 0})</span>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            {c.image_url ? (
                              <img
                                src={c.image_url}
                                alt={c.name}
                                className="w-10 h-10 rounded-lg object-contain bg-[#FAF7F2] border border-[#E8DFD0] p-1 flex-shrink-0"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-lg bg-[#FAF7F2] border border-[#E8DFD0] flex items-center justify-center text-[#8B7355] flex-shrink-0">
                                <FiFolder className="w-4 h-4" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="font-bold text-[#1A1A1A]">{c.name}</p>
                              {c.description && (
                                <p className="text-[11px] text-[#777] truncate max-w-xs">{c.description}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="p-4 text-[#666] font-mono text-[11px]">{c.slug}</td>
                        <td className="p-4 text-[#555]">
                          <div className="flex flex-wrap items-center gap-1">
                            {c.subcategories && c.subcategories.length > 0 ? (
                              c.subcategories.map((sc) => (
                                <span
                                  key={sc.id}
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                    sc.is_active !== false
                                      ? 'bg-[#F5EFE3] text-[#8B7355]'
                                      : 'bg-neutral-100 text-neutral-400 line-through'
                                  }`}
                                >
                                  {sc.name}
                                </span>
                              ))
                            ) : (
                              <span className="text-[#999]">—</span>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setExpandedCatId(isExpanded ? null : c.id);
                                setEditingSub(null);
                                setNewSubName('');
                              }}
                              className="ml-1 text-[10px] font-bold text-[#8B7355] hover:underline cursor-pointer"
                            >
                              {isExpanded ? 'Close' : 'Edit'}
                            </button>
                          </div>
                        </td>
                        <td className="p-4 font-bold text-[#1A1A1A]">{c.product_count ?? 0}</td>
                        <td className="p-4">
                          <span
                            className={`px-2 py-0.5 text-[9px] font-bold rounded uppercase ${
                              c.is_active !== false
                                ? 'bg-green-100 text-green-800'
                                : 'bg-neutral-200 text-neutral-600'
                            }`}
                          >
                            {c.is_active !== false ? 'Active' : 'Hidden'}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEditModal(c)}
                              className="p-1.5 text-[#8B7355] hover:text-[#1A1A1A] hover:bg-[#FAF7F2] rounded-lg transition-colors cursor-pointer"
                              title="Edit category"
                            >
                              <FiEdit2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(c.id, c.name)}
                              className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                              title="Delete category"
                            >
                              <FiTrash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expanded Subcategories Editor */}
                      {isExpanded && (
                        <tr className="bg-[#FAF7F2]/80">
                          <td colSpan={7} className="p-4">
                            <div className="bg-white border border-[#E8DFD0] rounded-xl p-4 space-y-3">
                              <div className="flex items-center justify-between border-b border-[#F5EFE3] pb-2">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-[#1A1A1A]">
                                  Subcategories under {c.name}
                                </span>
                                <form
                                  onSubmit={(e) => handleAddSubcategory(e, c.id)}
                                  className="flex items-center gap-2"
                                >
                                  <input
                                    type="text"
                                    value={newSubName}
                                    onChange={(e) => setNewSubName(e.target.value)}
                                    placeholder="New subcategory name..."
                                    className="text-xs px-3 py-1.5 rounded-lg border border-[#E8DFD0] bg-[#FAF7F2]"
                                  />
                                  <button
                                    type="submit"
                                    disabled={subSaving}
                                    className="px-3 py-1.5 bg-[#1A1A1A] hover:bg-[#8B7355] text-white text-[11px] font-bold rounded-lg cursor-pointer disabled:opacity-50"
                                  >
                                    + Add
                                  </button>
                                </form>
                              </div>

                              {(c.subcategories || []).length === 0 ? (
                                <p className="text-xs text-[#888]">No subcategories yet.</p>
                              ) : (
                                <div className="space-y-2">
                                  {(c.subcategories || []).map((sc) =>
                                    editingSub?.id === sc.id ? (
                                      <div
                                        key={sc.id}
                                        className="flex flex-wrap items-center gap-2 p-2 rounded-lg bg-[#FAF7F2] border border-[#E8DFD0]"
                                      >
                                        <input
                                          type="text"
                                          value={editingSub.name}
                                          onChange={(e) =>
                                            setEditingSub((prev) => ({ ...prev, name: e.target.value }))
                                          }
                                          className="text-xs px-2.5 py-1.5 rounded border border-[#E8DFD0] bg-white font-semibold"
                                        />
                                        <input
                                          type="text"
                                          value={editingSub.slug}
                                          onChange={(e) =>
                                            setEditingSub((prev) => ({ ...prev, slug: e.target.value }))
                                          }
                                          className="text-xs px-2.5 py-1.5 rounded border border-[#E8DFD0] bg-white font-mono"
                                        />
                                        <label className="flex items-center gap-1 text-[11px] font-semibold text-[#555]">
                                          <input
                                            type="checkbox"
                                            checked={editingSub.is_active !== false}
                                            onChange={(e) =>
                                              setEditingSub((prev) => ({ ...prev, is_active: e.target.checked }))
                                            }
                                          />
                                          Active
                                        </label>
                                        <button
                                          type="button"
                                          onClick={handleSaveSubEdit}
                                          disabled={subSaving}
                                          className="p-1.5 text-green-700 hover:bg-green-50 rounded cursor-pointer"
                                          title="Save"
                                        >
                                          <FiCheck className="w-4 h-4" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setEditingSub(null)}
                                          className="p-1.5 text-[#777] hover:bg-neutral-100 rounded cursor-pointer"
                                          title="Cancel"
                                        >
                                          <FiX className="w-4 h-4" />
                                        </button>
                                      </div>
                                    ) : (
                                      <div
                                        key={sc.id}
                                        className="flex items-center justify-between px-3 py-1.5 rounded-lg border border-[#F5EFE3] hover:bg-[#FAF7F2]/60"
                                      >
                                        <div className="flex items-center gap-3">
                                          <span className="font-bold text-[#1A1A1A]">{sc.name}</span>
                                          <span className="text-[11px] font-mono text-[#777]">{sc.slug}</span>
                                          {sc.is_active === false && (
                                            <span className="px-1.5 py-0.5 text-[9px] font-bold bg-neutral-200 text-neutral-600 rounded uppercase">
                                              Hidden
                                            </span>
                                          )}
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                          <button
                                            type="button"
                                            onClick={() => setEditingSub({ ...sc })}
                                            className="p-1 text-[#8B7355] hover:text-[#1A1A1A] cursor-pointer"
                                            title="Edit subcategory"
                                          >
                                            <FiEdit2 className="w-3.5 h-3.5" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleDeleteSub(sc.id, sc.name)}
                                            className="p-1 text-red-500 hover:text-red-700 cursor-pointer"
                                            title="Delete subcategory"
                                          >
                                            <FiTrash2 className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      </div>
                                    )
                                  )}
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
