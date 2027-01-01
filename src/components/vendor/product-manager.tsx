"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { toast } from "react-hot-toast";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import type { Product } from "@/types/product";
import { categorySlugs as CATEGORIES } from "@/lib/categories";
import { friendlyError, parseResponse } from "@/lib/http";
import { SKIN_CONCERNS, SKIN_TYPES } from "@/lib/skin-attributes";

interface FormData {
  name: string;
  description: string;
  price: string;
  image: string;
  category: string;
  brand: string;
  stock: string;
  skinTypes: string[];
  concerns: string[];
  keyIngredients: string;
  contraindications: string;
}

const splitList = (v: string) =>
  v.split(",").map((x) => x.trim()).filter(Boolean);

function toggle(list: string[], value: string) {
  return list.includes(value) ? list.filter((x) => x !== value) : [...list, value];
}

const ADD_NEW_CATEGORY = "__add_new_category__";

const EMPTY_FORM: FormData = {
  name: "",
  description: "",
  price: "",
  image: "",
  category: CATEGORIES[0],
  brand: "",
  stock: "0",
  skinTypes: [],
  concerns: [],
  keyIngredients: "",
  contraindications: "",
};

export default function ProductManager({ initialProducts }: { initialProducts: Product[] }) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormData>(EMPTY_FORM);
  const [newCategoryMode, setNewCategoryMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filtered = initialProducts.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase())
  );

  function openCreate() {
    setForm(EMPTY_FORM);
    setNewCategoryMode(false);
    setEditingId(null);
    setShowForm(true);
  }

  function openEdit(product: Product) {
    setForm({
      name: product.name,
      description: product.description,
      price: String(product.price),
      image: product.image,
      category: product.category,
      brand: product.brand ?? "",
      stock: String(product.stock),
      skinTypes: product.skinTypes ?? [],
      concerns: product.concerns ?? [],
      keyIngredients: (product.keyIngredients ?? []).join(", "),
      contraindications: (product.contraindications ?? []).join(", "),
    });
    setNewCategoryMode(!CATEGORIES.includes(product.category));
    setEditingId(product.id);
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    try {
      const payload = {
        name: form.name,
        description: form.description,
        price: Number(form.price),
        image: form.image,
        category: form.category.trim().toLowerCase(),
        brand: form.brand.trim() || null,
        stock: Number(form.stock),
        skinTypes: form.skinTypes,
        concerns: form.concerns,
        keyIngredients: splitList(form.keyIngredients),
        contraindications: splitList(form.contraindications),
      };

      const res = await fetch(
        editingId ? `/api/vendor/products/${editingId}` : "/api/vendor/products",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      await parseResponse(res, "Failed to save product.");

      toast.success(editingId ? "Product updated." : "Product created.");
      setShowForm(false);
      router.refresh();
    } catch (err) {
      toast.error(friendlyError(err, "Something went wrong. Please try again."));
    } finally {
      setSaving(false);
    }
  }

  async function handleImageUpload(file: File) {
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file.");
      return;
    }

    setUploading(true);
    try {
      const presignRes = await fetch("/api/uploads/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          contentType: file.type,
          size: file.size,
        }),
      });
      const presign = await presignRes.json();
      if (!presignRes.ok) throw new Error(presign.error || "Could not prepare upload.");

      const uploadRes = await fetch(presign.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!uploadRes.ok) throw new Error("Upload failed. Please try again.");

      setForm((prev) => ({ ...prev, image: presign.publicUrl }));
      toast.success("Image uploaded.");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(product: Product) {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;

    setDeletingId(product.id);
    try {
      const res = await fetch(`/api/vendor/products/${product.id}`, { method: "DELETE" });
      await parseResponse(res, "Failed to delete product.");

      toast.success("Product deleted.");
      router.refresh();
    } catch (err) {
      toast.error(friendlyError(err, "Something went wrong. Please try again."));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products..."
          className="border border-ink-300 rounded-lg px-3 py-2 text-sm w-full sm:w-72 focus:outline-none focus:ring-2 focus:ring-brand-300"
        />
        <button
          onClick={openCreate}
          className="flex items-center justify-center gap-2 bg-brand-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-brand-700 transition"
        >
          <Plus size={16} /> Add Product
        </button>
      </div>

      {/* Create/Edit form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-surface rounded-xl shadow-sm border p-5 space-y-4"
        >
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-ink-900">
              {editingId ? "Edit Product" : "New Product"}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-ink-400 hover:text-ink-600"
              aria-label="Close form"
            >
              <X size={18} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="text-sm font-medium text-ink-700 space-y-1 block">
              Name
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full border border-ink-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-300"
              />
            </label>
            <label className="text-sm font-medium text-ink-700 space-y-1 block">
              Category
              {newCategoryMode ? (
                <>
                  <input
                    required
                    placeholder="e.g. face-serums"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full border border-ink-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-300"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setNewCategoryMode(false);
                      setForm({ ...form, category: CATEGORIES[0] });
                    }}
                    className="text-xs text-brand-600 hover:underline"
                  >
                    Pick an existing category instead
                  </button>
                </>
              ) : (
                <select
                  value={form.category}
                  onChange={(e) => {
                    if (e.target.value === ADD_NEW_CATEGORY) {
                      setNewCategoryMode(true);
                      setForm({ ...form, category: "" });
                    } else {
                      setForm({ ...form, category: e.target.value });
                    }
                  }}
                  className="w-full border border-ink-300 rounded-lg px-3 py-2 bg-surface focus:outline-none focus:ring-2 focus:ring-brand-300"
                >
                  {!CATEGORIES.includes(form.category) && (
                    <option value={form.category}>{form.category}</option>
                  )}
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  <option value={ADD_NEW_CATEGORY}>＋ Add new category</option>
                </select>
              )}
            </label>
            <label className="text-sm font-medium text-ink-700 space-y-1 block">
              Brand
              <input
                maxLength={100}
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                placeholder="e.g. TWG, SADOER, CENTELLA..."
                className="w-full border border-ink-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-300"
              />
            </label>
            <label className="text-sm font-medium text-ink-700 space-y-1 block sm:col-span-2">
              Description
              <textarea
                required
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full border border-ink-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-300"
              />
            </label>
            <label className="text-sm font-medium text-ink-700 space-y-1 block">
              Price (₵)
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full border border-ink-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-300"
              />
            </label>
            <label className="text-sm font-medium text-ink-700 space-y-1 block">
              Stock
              <input
                required
                type="number"
                min="0"
                step="1"
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                className="w-full border border-ink-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-300"
              />
            </label>
            <div className="text-sm font-medium text-ink-700 space-y-1 block sm:col-span-2">
              <span>Suits skin types (used by the skin advisor)</span>
              <div className="flex flex-wrap gap-2">
                {SKIN_TYPES.map((o) => {
                  const on = form.skinTypes.includes(o.value);
                  return (
                    <button
                      key={o.value}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setForm({ ...form, skinTypes: toggle(form.skinTypes, o.value) })}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${on ? "border-brand-600 bg-brand-600 text-white" : "border-ink-300 text-ink-700 hover:bg-brand-50"}`}
                    >
                      {o.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="text-sm font-medium text-ink-700 space-y-1 block sm:col-span-2">
              <span>Helps with concerns</span>
              <div className="flex flex-wrap gap-2">
                {SKIN_CONCERNS.map((o) => {
                  const on = form.concerns.includes(o.value);
                  return (
                    <button
                      key={o.value}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setForm({ ...form, concerns: toggle(form.concerns, o.value) })}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${on ? "border-brand-600 bg-brand-600 text-white" : "border-ink-300 text-ink-700 hover:bg-brand-50"}`}
                    >
                      {o.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <label className="text-sm font-medium text-ink-700 space-y-1 block sm:col-span-2">
              Key ingredients (comma separated)
              <input
                value={form.keyIngredients}
                onChange={(e) => setForm({ ...form, keyIngredients: e.target.value })}
                placeholder="niacinamide, ceramides"
                className="w-full border border-ink-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-300"
              />
            </label>
            <label className="text-sm font-medium text-ink-700 space-y-1 block sm:col-span-2">
              Avoid if (comma separated, e.g. pregnancy, fragrance)
              <input
                value={form.contraindications}
                onChange={(e) => setForm({ ...form, contraindications: e.target.value })}
                placeholder="pregnancy, fragrance"
                className="w-full border border-ink-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-300"
              />
            </label>
            <div className="text-sm font-medium text-ink-700 space-y-1 block sm:col-span-2">
              <span>Product image</span>
              <div className="flex gap-2">
                <input
                  required
                  placeholder="/products/my-product.jpg or https://..."
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  className="w-full border border-ink-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-300"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="shrink-0 border border-brand-600 text-brand-700 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-brand-50 transition disabled:opacity-50"
                >
                  {uploading ? "Uploading..." : "Upload"}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleImageUpload(file);
                    e.target.value = "";
                  }}
                />
              </div>
              {form.image && (
                <div className="relative w-16 h-16 rounded-lg bg-brand-50 overflow-hidden">
                  <Image
                    src={form.image}
                    alt="Selected product image"
                    fill
                    sizes="64px"
                    className="object-contain p-1"
                    unoptimized
                  />
                </div>
              )}
            </div>
          </div>

          <div className="flex gap-3 justify-end">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-sm text-ink-600 hover:text-ink-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="bg-brand-600 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-brand-700 transition disabled:bg-brand-400"
            >
              {saving ? "Saving..." : editingId ? "Save Changes" : "Create Product"}
            </button>
          </div>
        </form>
      )}

      {/* Product list */}
      <div className="bg-surface rounded-xl shadow-sm border overflow-hidden">
        {filtered.length === 0 ? (
          <p className="p-6 text-sm text-ink-500">No products found.</p>
        ) : (
          <ul className="divide-y divide-ink-100">
            {filtered.map((product) => (
              <li key={product.id} className="flex items-center gap-4 p-4">
                <div className="relative w-14 h-14 shrink-0 rounded-lg bg-brand-50 overflow-hidden">
                  <Image
                    src={product.image || "/placeholder.png"}
                    alt={product.name}
                    fill
                    sizes="56px"
                    className="object-contain p-1"
                    unoptimized
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-ink-900 truncate">{product.name}</p>
                  <p className="text-xs text-ink-500">
                    {product.brand ? `${product.brand} · ` : ""}₵{product.price.toFixed(2)} ·{" "}
                    {product.category} ·{" "}
                    <span className={product.stock === 0 ? "text-red-600 font-semibold" : ""}>
                      {product.stock} in stock
                    </span>
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => openEdit(product)}
                    className="p-2 rounded-lg text-ink-500 hover:bg-brand-50 hover:text-brand-600 transition"
                    aria-label={`Edit ${product.name}`}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    onClick={() => handleDelete(product)}
                    disabled={deletingId === product.id}
                    className="p-2 rounded-lg text-ink-500 hover:bg-red-50 hover:text-red-600 transition disabled:opacity-40"
                    aria-label={`Delete ${product.name}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
