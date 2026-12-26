import { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import Button from "../../components/Button/Button";
import Icon from "../../components/Icon/Icon";
import ListActions from "../../components/Common/List/ListActions";
import ListView from "../../components/Common/List/ListView";
import Modal from "../../components/Modal/Modal";
import SearchForm from "../../components/Common/List/SearchForm";
import Text from "../../components/Text/Text";
import {
  createProductRequest,
  deleteProductRequest,
  fetchProductsRequest,
  updateProductRequest,
} from "../../services/api";
import {
  removeAvailableProduct,
  setProductList,
  upsertAvailableProduct,
} from "../../redux/productsSlice";
import styles from "./ProductsPage.module.css";

const ProductsPage = () => {
  const dispatch = useDispatch();
  const products = useSelector((state) => state.products.listed);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formName, setFormName] = useState("");
  const [formActive, setFormActive] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadProducts = useCallback(async () => {
    try {
      dispatch(setProductList(await fetchProductsRequest({ search, includeInactive: true })));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : String(requestError));
    } finally {
      setLoading(false);
    }
  }, [dispatch, search]);

  useEffect(() => {
    let active = true;
    fetchProductsRequest({ search, includeInactive: true })
      .then((result) => {
        if (active) {
          dispatch(setProductList(result));
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : String(requestError));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [dispatch, search]);

  const openCreate = () => {
    setEditingProduct(null);
    setFormName("");
    setFormActive(true);
    setFormOpen(true);
  };

  const openEdit = (product) => {
    setEditingProduct(product);
    setFormName(product.name);
    setFormActive(product.status === "Active");
    setFormOpen(true);
  };

  const saveProduct = async (event) => {
    event.preventDefault();
    const name = formName.trim();
    if (!name) {
      toast.error("Enter a product name.");
      return;
    }
    setSaving(true);
    setLoading(true);
    setError("");
    try {
      if (editingProduct) {
        const product = await updateProductRequest(editingProduct.id, { name, isActive: formActive });
        dispatch(upsertAvailableProduct(product));
        toast.success("Product updated.");
      } else {
        const product = await createProductRequest({ name, isActive: formActive });
        dispatch(upsertAvailableProduct(product));
        toast.success("Product created.");
      }
      setFormOpen(false);
      await loadProducts();
    } catch (requestError) {
      toast.error(requestError instanceof Error ? requestError.message : String(requestError));
      setLoading(false);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    setError("");
    try {
      await deleteProductRequest(deleteTarget.id);
      dispatch(removeAvailableProduct(deleteTarget.id));
      toast.success("Product deleted.");
      setDeleteTarget(null);
    } catch (requestError) {
      toast.error(requestError instanceof Error ? requestError.message : String(requestError));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: "name", label: "Product" },
    {
      key: "status",
      label: "Status",
      render: (product) => (
        <span className={`${styles.status} ${product.status === "Active" ? styles.active : styles.inactive}`}>
          {product.status}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      render: (product) => (
        <ListActions actions={[
          { icon: "edit", label: `Edit ${product.name}`, tooltip: "Edit", onClick: () => openEdit(product) },
          { icon: "trash", label: `Delete ${product.name}`, tooltip: "Delete", danger: true, onClick: () => setDeleteTarget(product) },
        ]} />
      ),
    },
  ];

  return (
    <div className={styles.page}>
      <ListView
        title="Products"
        description={`${products.length.toLocaleString("en-IN")} product${products.length === 1 ? "" : "s"}`}
        actions={(
          <Button type="button" onClick={openCreate}>
            <Icon name="plus" size={18} /> Add product
          </Button>
        )}
        columns={columns}
        data={products}
        rowKey="id"
        loading={loading}
        emptyMessage={search ? "No products match your search." : "No products found."}
        searchForm={(
          <SearchForm
            onSubmit={(event) => {
              event.preventDefault();
              const nextSearch = searchInput.trim();
              if (nextSearch === search) {
                setError("");
                loadProducts();
              } else {
                setLoading(true);
                setError("");
                setSearch(nextSearch);
              }
            }}
            onClear={() => {
              setSearchInput("");
              if (search) {
                setLoading(true);
                setError("");
                setSearch("");
              } else {
                loadProducts();
              }
            }}
          >
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search products"
              aria-label="Search products"
            />
          </SearchForm>
        )}
      />
      {error && <Text role="alert" className={styles.error}>{error}</Text>}
      {formOpen && (
        <Modal
          title={editingProduct ? "Edit product" : "Add product"}
          onClose={() => setFormOpen(false)}
          size="small"
          footer={(
            <div className={styles.formActions}>
              <Button type="button" variant="secondary" onClick={() => setFormOpen(false)}>Cancel</Button>
              <Button type="submit" form="product-form" loading={saving}>{editingProduct ? "Save changes" : "Create product"}</Button>
            </div>
          )}
        >
          <form id="product-form" className={styles.form} onSubmit={saveProduct}>
            <label>
              <span>Product name</span>
              <input
                autoFocus
                maxLength={200}
                required
                value={formName}
                onChange={(event) => setFormName(event.target.value)}
              />
            </label>
            <label className={styles.activeField}>
              <input
                type="checkbox"
                checked={formActive}
                onChange={(event) => setFormActive(event.target.checked)}
              />
              <span>Active</span>
            </label>
          </form>
        </Modal>
      )}
      {deleteTarget && (
        <Modal
          title="Delete product?"
          onClose={() => setDeleteTarget(null)}
          size="small"
          footer={(
            <div className={styles.formActions}>
              <Button type="button" variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
              <Button type="button" variant="danger" loading={deleting} onClick={confirmDelete}>Delete product</Button>
            </div>
          )}
        >
          <p className={styles.confirmText}>
            <strong>{deleteTarget.name}</strong> will be permanently removed from the product catalog.
            Existing invoices will keep their product name and amounts, but this product will no longer be available on new invoices.
          </p>
        </Modal>
      )}
    </div>
  );
};

export default ProductsPage;
