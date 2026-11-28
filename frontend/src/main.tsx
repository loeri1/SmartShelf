import React, { useState, useEffect, useCallback, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  Package,
  Truck,
  ArrowLeftRight,
  ScanLine,
  ClipboardList,
  Bell,
  BarChart3,
  Users,
  Settings,
  LogOut,
  Search,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  ChevronRight,
  Warehouse,
  Menu,
  X,
  Check,
  Download,
  RefreshCw,
  Leaf,
  Camera,
  SquarePen,
  Trash2,
  MoreHorizontal,
  Eye,
  EyeOff,
} from "lucide-react";
import "./styles.css";

type Row = Record<string, any>;
type Field = {
  key: string;
  label: string;
  type?: string;
  required?: boolean;
  options?: { value: any; label: string }[];
  min?: number;
  step?: string;
  help?: string;
};
type Modal = {
  title: string;
  fields: Field[];
  initial?: Row;
  submit: (values: Row) => Promise<any>;
  lines?: "order" | "audit" | "receive";
  order?: Row;
};
const money = (v: any) =>
  new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(
    Number(v || 0),
  );
const date = (v: any) =>
  v
    ? new Intl.DateTimeFormat("en-PH", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Manila",
      }).format(new Date(v))
    : "—";
const label = (v: string) =>
  v?.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
const nav = [
  ["Overview", LayoutDashboard],
  ["Products", Package],
  ["Suppliers", Truck],
  ["Inventory", Warehouse],
  ["Stock movements", ArrowLeftRight],
  ["Sales", BarChart3],
  ["Barcode scanner", ScanLine],
  ["Purchase orders", ClipboardList],
  ["Inventory audits", ClipboardList],
  ["Alerts", Bell],
  ["Reports", BarChart3],
  ["Team", Users],
  ["Settings", Settings],
] as const;
function App() {
  const [token, setToken] = useState(""),
    [user, setUser] = useState<Row | null>(null),
    [page, setPage] = useState("Overview"),
    [data, setData] = useState<any>(null),
    [products, setProducts] = useState<Row[]>([]),
    [suppliers, setSuppliers] = useState<Row[]>([]),
    [locations, setLocations] = useState<Row[]>([]),
    [categories, setCategories] = useState<Row[]>([]),
    [notifications, setNotifications] = useState<Row[]>([]),
    [search, setSearch] = useState(""),
    [filterLocation, setFilterLocation] = useState(""),
    [filterActive, setFilterActive] = useState(""),
    [sort, setSort] = useState("createdAt"),
    [pageNumber, setPageNumber] = useState(1),
    [loading, setLoading] = useState(false),
    [error, setError] = useState(""),
    [toast, setToast] = useState(""),
    [modal, setModal] = useState<Modal | null>(null),
    [detail, setDetail] = useState<Row | null>(null),
    [mobile, setMobile] = useState(false);
  const api = useCallback(
    async (path: string, method = "GET", body?: any, download = false) => {
      const r = await fetch("/api/" + path, {
        method,
        headers: {
          ...(body ? { "Content-Type": "application/json" } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (r.status === 401 && token) {
        setToken("");
        setUser(null);
        throw new Error("Your session expired. Please sign in again.");
      }
      if (!r.ok) {
        let d;
        try {
          d = await r.json();
        } catch {}
        throw new Error(
          Array.isArray(d?.message)
            ? d.message.join(". ")
            : d?.message || `Request failed (${r.status})`,
        );
      }
      return download ? r.blob() : r.status === 204 ? null : r.json();
    },
    [token],
  );
  const notify = (text: string) => {
    setToast(text);
    setTimeout(() => setToast(""), 4500);
  };
  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const paths: Record<string, string> = {
        Overview: "dashboard",
        Products: `products?search=${encodeURIComponent(search)}&page=${pageNumber}&limit=12&sort=${sort}${filterActive ? "&active=" + filterActive : ""}`,
        Suppliers: `suppliers?search=${encodeURIComponent(search)}&page=${pageNumber}&limit=12${filterActive ? "&active=" + filterActive : ""}`,
        Inventory: `inventory/balances?search=${encodeURIComponent(search)}&page=${pageNumber}&limit=15${filterLocation ? "&locationId=" + filterLocation : ""}`,
        "Stock movements": `inventory/movements?page=${pageNumber}&limit=15${filterLocation ? "&locationId=" + filterLocation : ""}`,
        Sales: `v1/sales?page=${pageNumber}&limit=15`,
        "Purchase orders": "purchase-orders",
        "Inventory audits": "audits",
        Alerts: "alerts",
        Reports: "reports",
        Team: "users",
        Settings: "settings",
      };
      if (paths[page]) setData(await api(paths[page]));
      if (page === "Alerts" && user?.role === "manager")
        setNotifications(await api("notifications"));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [
    token,
    page,
    search,
    pageNumber,
    filterLocation,
    filterActive,
    sort,
    api,
    user?.role,
  ]);
  const lookups = useCallback(async () => {
    if (!token) return;
    try {
      const all = async (resource: string) => {
        const items: Row[] = [];
        let page = 1;
        while (true) {
          const batch = await api(
            `${resource}?limit=100&active=true&page=${page}`,
          );
          items.push(...batch.items);
          if (items.length >= batch.total || batch.items.length === 0)
            return items;
          page++;
        }
      };
      const [p, s, l, c] = await Promise.all([
        all("products"),
        all("suppliers"),
        api("locations"),
        api("categories"),
      ]);
      setProducts(p);
      setSuppliers(s);
      setLocations(l);
      setCategories(c);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [token, api]);
  useEffect(() => {
    const id = setTimeout(load, 200);
    return () => clearTimeout(id);
  }, [load]);
  useEffect(() => {
    lookups();
  }, [lookups]);
  const go = (name: string) => {
    setPage(name);
    setData(null);
    setDetail(null);
    setSearch("");
    setFilterLocation("");
    setFilterActive("");
    setPageNumber(1);
    setMobile(false);
  };
  const execute = async (fn: () => Promise<any>, message = "Changes saved") => {
    try {
      await fn();
      notify(message);
      await load();
      await lookups();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const remove = (path: string, name: string) => {
    if (
      window.confirm(
        `Delete ${name}? Referenced records may need to be archived instead.`,
      )
    )
      execute(() => api(path, "DELETE"), "Record deleted");
  };
  const opts = (rows: Row[]) =>
    rows.map((r) => ({ value: r.id, label: r.name }));
  const productFields: Field[] = [
    { key: "name", label: "Product name", required: true },
    { key: "sku", label: "SKU", required: true },
    { key: "barcode", label: "Barcode", required: true },
    { key: "description", label: "Description", type: "textarea" },
    { key: "unit", label: "Unit", required: true },
    {
      key: "cost",
      label: "Unit cost (PHP)",
      type: "number",
      min: 0,
      step: "0.01",
      required: true,
    },
    {
      key: "price",
      label: "Selling price (PHP)",
      type: "number",
      min: 0,
      step: "0.01",
      required: true,
    },
    {
      key: "reorderThreshold",
      label: "Reorder threshold",
      type: "number",
      min: 0,
      required: true,
    },
    {
      key: "targetStock",
      label: "Target stock",
      type: "number",
      min: 1,
      required: true,
    },
    {
      key: "categoryId",
      label: "Category",
      type: "select",
      options: opts(categories),
    },
    {
      key: "supplierIds",
      label: "Suppliers",
      type: "multiselect",
      options: opts(suppliers),
      help: "Hold Ctrl or Command to select multiple suppliers.",
    },
    { key: "active", label: "Active product", type: "checkbox" },
  ];
  const supplierFields: Field[] = [
    { key: "name", label: "Supplier name", required: true },
    { key: "contactPerson", label: "Contact person" },
    { key: "email", label: "Email", type: "email" },
    { key: "phone", label: "Phone" },
    { key: "address", label: "Address", type: "textarea" },
    { key: "active", label: "Active supplier", type: "checkbox" },
  ];
  const editProduct = (row?: Row) =>
    setModal({
      title: row ? "Edit product" : "New product",
      fields: productFields,
      initial: row
        ? {
            ...row,
            cost: Number(row.cost),
            price: Number(row.price),
            categoryId: row.category?.id || "",
            supplierIds: row.suppliers?.map((s: Row) => s.id) || [],
          }
        : {
            unit: "piece",
            cost: 0,
            price: 0,
            reorderThreshold: 5,
            targetStock: 30,
            active: true,
            supplierIds: [],
          },
      submit: (v) =>
        api("products" + (row ? "/" + row.id : ""), row ? "PUT" : "POST", v),
    });
  const editSupplier = (row?: Row) =>
    setModal({
      title: row ? "Edit supplier" : "New supplier",
      fields: supplierFields,
      initial: row || { active: true },
      submit: (v) =>
        api("suppliers" + (row ? "/" + row.id : ""), row ? "PUT" : "POST", v),
    });
  const stockForm = (product?: Row, kind = "intake") =>
    setModal({
      title: "Record stock movement",
      fields: [
        {
          key: "productId",
          label: "Product",
          type: "select",
          options: opts(products),
          required: true,
        },
        {
          key: "locationId",
          label: "Location",
          type: "select",
          options: opts(locations),
          required: true,
        },
        {
          key: "kind",
          label: "Movement type",
          type: "select",
          options: [
            "intake",
            "sale",
            "stock_out",
            ...(user?.role === "manager" ? ["adjustment"] : []),
          ].map((s) => ({ value: s, label: label(s) })),
          required: true,
        },
        {
          key: "quantity",
          label: "Quantity",
          type: "number",
          required: true,
          help: "Positive units for intake, sale, or stock-out. Manager adjustments may be negative.",
        },
        { key: "reason", label: "Reason or reference", required: true },
      ],
      initial: { productId: product?.id || "", kind, quantity: 1 },
      submit: (v) =>
        api("inventory/movements", "POST", {
          ...v,
          idempotencyKey: crypto.randomUUID(),
        }),
    });
  const transferForm = (product?: Row) =>
    setModal({
      title: "Transfer stock",
      fields: [
        {
          key: "productId",
          label: "Product",
          type: "select",
          options: opts(products),
          required: true,
        },
        {
          key: "sourceId",
          label: "From location",
          type: "select",
          options: opts(locations),
          required: true,
        },
        {
          key: "destinationId",
          label: "To location",
          type: "select",
          options: opts(locations),
          required: true,
        },
        {
          key: "quantity",
          label: "Quantity",
          type: "number",
          min: 1,
          required: true,
        },
        { key: "reason", label: "Reason", required: true },
      ],
      initial: { productId: product?.id || "", quantity: 1 },
      submit: (v) =>
        api("inventory/transfers", "POST", {
          ...v,
          idempotencyKey: crypto.randomUUID(),
        }),
    });
  const auditForm = (product?: Row) =>
    setModal({
      title: "Start inventory audit",
      fields: [
        {
          key: "locationId",
          label: "Location",
          type: "select",
          options: opts(locations),
          required: true,
        },
        { key: "reason", label: "Reason", required: true },
      ],
      initial: {
        items: product ? [{ productId: product.id, counted: 0 }] : [],
      },
      lines: "audit",
      submit: (v) => api("audits", "POST", v),
    });
  const orderForm = (row?: Row) =>
    setModal({
      title: row ? "Edit draft order" : "New purchase order",
      fields: [
        {
          key: "supplierId",
          label: "Supplier",
          type: "select",
          options: opts(suppliers),
          required: true,
        },
        {
          key: "locationId",
          label: "Receiving location",
          type: "select",
          options: opts(locations),
          required: true,
        },
      ],
      lines: "order",
      initial: row
        ? {
            supplierId: row.supplier.id,
            locationId: row.location.id,
            items: row.items.map((i: Row) => ({
              productId: i.product.id,
              quantity: i.quantity,
              unitCost: Number(i.unitCost),
            })),
          }
        : { items: [] },
      submit: (v) =>
        api(
          "purchase-orders" + (row ? "/" + row.id : ""),
          row ? "PUT" : "POST",
          v,
        ),
    });
  const canStock = ["manager", "clerk"].includes(user?.role),
    canPurchase = ["manager", "purchasing"].includes(user?.role),
    manager = user?.role === "manager";
  if (!token)
    return (
      <Login
        onLogin={async (email, password) => {
          const d = await api("auth/login", "POST", { email, password });
          setToken(d.accessToken);
          setUser(d.user);
          setPage("Overview");
        }}
      />
    );
  const rows: Row[] = Array.isArray(data) ? data : data?.items || [];
  const actions = (edit: () => void, del: () => void) => (
    <div className="row-actions">
      <button title="Edit" aria-label="Edit record" onClick={edit}>
        <SquarePen size={16} />
      </button>
      <button title="Delete" aria-label="Delete record" onClick={del}>
        <Trash2 size={16} />
      </button>
    </div>
  );
  return (
    <div className="app">
      <aside className={mobile ? "sidebar open" : "sidebar"}>
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            go("Overview");
          }}
        >
          <div className="brand-icon">
            <Package size={25} />
          </div>
          <span>
            SmartShelf<span className="brand-caption">RETAIL WORKSPACE</span>
          </span>
        </a>
        <p className="nav-label">WORKSPACE</p>
        <nav>
          {nav
            .filter(
              ([n]) =>
                !(["Team", "Settings", "Sales"].includes(n) && !manager) &&
                !(n === "Reports" && !canPurchase),
            )
            .map(([name, Icon]) => (
              <button
                key={name}
                className={page === name ? "active" : ""}
                onClick={() => go(name)}
              >
                <Icon size={19} />
                <span>{name}</span>
                {name === "Overview" && <span className="nav-dot" />}
              </button>
            ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="workspace-note">
            <Leaf size={20} />
            <div>
              Less waste. Better stock.
              <small>A little clarity goes a long way.</small>
            </div>
          </div>
          <div className="profile">
            <span className="avatar">
              {user?.name?.slice(0, 2).toUpperCase()}
            </span>
            <div>
              {user?.name}
              <small>{label(user?.role)}</small>
            </div>
            <button
              title="Sign out"
              onClick={() => {
                setToken("");
                setUser(null);
              }}
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>
      {mobile && <div className="scrim" onClick={() => setMobile(false)} />}
      <div className="workspace">
        <header className="topbar">
          <button
            className="mobile-menu icon-button"
            onClick={() => setMobile(!mobile)}
            aria-label="Open navigation"
          >
            <Menu />
          </button>
          <div className="breadcrumb">
            Workspace <ChevronRight size={14} /> <strong>{page}</strong>
          </div>
          <div className="topbar-right">
            <span className="connection">
              <i /> Live workspace
            </span>
            <button
              className="icon-button"
              title="Alerts"
              onClick={() => go("Alerts")}
            >
              <Bell size={19} />
            </button>
            <span className="avatar small">
              {user?.name?.slice(0, 2).toUpperCase()}
            </span>
          </div>
        </header>
        <main>
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                SMARTSHELF / {page === "Overview" ? "AT A GLANCE" : "WORKSPACE"}
              </div>
              <h1>
                {page === "Overview" ? "Your inventory, in order." : page}
              </h1>
              <p>
                {
                  (
                    {
                      Overview:
                        "A clear view of your stock, so you can focus on what’s next.",
                      Products: "Everything you stock, organized in one place.",
                      Suppliers:
                        "Good inventory starts with good relationships.",
                      Inventory:
                        "Know what’s available, and exactly where it lives.",
                      "Stock movements":
                        "Every unit has a story. Keep a reliable record.",
                      Sales:
                        "Review quantities sold, selling-price snapshots, and the employee who processed each sale.",
                      "Barcode scanner":
                        "Find an item. Choose an action. Keep stock accurate.",
                      "Purchase orders":
                        "From replenishment to receiving, without the guesswork.",
                      "Inventory audits":
                        "Count with confidence. Reconcile with a clear trail.",
                      Alerts:
                        "A little attention now keeps your shelves ready.",
                      Reports:
                        "Turn your inventory history into useful perspective.",
                      Team: "The right access for the people behind your store.",
                      Settings: "Make this workspace work for your store.",
                    } as Row
                  )[page]
                }
              </p>
            </div>
            <div className="heading-actions">
              <button
                className="button secondary"
                onClick={load}
                disabled={loading}
              >
                <RefreshCw size={16} className={loading ? "spin" : ""} />{" "}
                Refresh
              </button>
              {page === "Products" && manager && (
                <button className="button" onClick={() => editProduct()}>
                  <Plus size={17} /> Add product
                </button>
              )}
              {page === "Sales" && canStock && (
                <button
                  className="button"
                  onClick={() => stockForm(undefined, "sale")}
                >
                  Record sale
                </button>
              )}
              {page === "Suppliers" && canPurchase && (
                <button className="button" onClick={() => editSupplier()}>
                  <Plus size={17} /> Add supplier
                </button>
              )}
              {page === "Purchase orders" && canPurchase && (
                <button className="button" onClick={() => orderForm()}>
                  <Plus size={17} /> New order
                </button>
              )}
              {page === "Inventory audits" && canStock && (
                <button className="button" onClick={() => auditForm()}>
                  <Plus size={17} /> Start audit
                </button>
              )}
              {page === "Team" && manager && (
                <button
                  className="button"
                  onClick={() =>
                    setModal({
                      title: "Add team member",
                      fields: [
                        { key: "name", label: "Full name", required: true },
                        {
                          key: "email",
                          label: "Email",
                          type: "email",
                          required: true,
                        },
                        {
                          key: "password",
                          label: "Initial password (12+ characters)",
                          type: "password",
                          help: "Use at least 12 characters. Share the initial password privately with this staff member.",
                          required: true,
                        },
                        {
                          key: "role",
                          label: "Role",
                          type: "select",
                          options: ["clerk", "purchasing", "manager"].map(
                            (s) => ({ value: s, label: label(s) }),
                          ),
                          required: true,
                        },
                      ],
                      submit: (v) => api("users", "POST", v),
                    })
                  }
                >
                  <Plus size={17} /> Add member
                </button>
              )}
            </div>
          </div>
          {error && (
            <div role="alert" className="error-banner">
              {error}
              <button aria-label="Dismiss error" onClick={() => setError("")}>
                <X size={16} />
              </button>
            </div>
          )}
          {loading && !data && (
            <div className="loading">
              <RefreshCw className="spin" /> Loading your workspace…
            </div>
          )}
          {page === "Overview" && data && (
            <>
              <div className="overview-date">
                {new Intl.DateTimeFormat("en-PH", {
                  dateStyle: "full",
                  timeZone: "Asia/Manila",
                }).format(new Date())}
                <span>All locations</span>
              </div>
              <section className="stats">
                <Stat
                  title="Inventory value"
                  value={money(data.inventoryValue)}
                  icon={<Package size={19} />}
                  note="At current standard cost"
                />
                <Stat
                  title="Units on hand"
                  value={Number(data.totalUnits).toLocaleString()}
                  icon={<Warehouse size={19} />}
                  note={`${data.activeProducts} active products`}
                />
                <Stat
                  title="Needs attention"
                  value={data.lowStock.length}
                  icon={<Bell size={19} />}
                  note={`${data.outOfStock} products out of stock`}
                  warm
                />
                <Stat
                  title="Open purchase orders"
                  value={data.pendingOrders}
                  icon={<ClipboardList size={19} />}
                  note={`${data.activeSuppliers} active suppliers`}
                />
              </section>
              <div className="overview-grid">
                <section className="panel stock-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>
                        Stock to keep an eye on{" "}
                        <span className="count">{data.lowStock.length}</span>
                      </h2>
                      <p>Products below their reorder threshold</p>
                    </div>
                    <button
                      className="text-button"
                      onClick={() => go("Inventory")}
                    >
                      View inventory <ArrowUpRight size={15} />
                    </button>
                  </div>
                  {data.lowStock.length ? (
                    <table>
                      <thead>
                        <tr>
                          <th>PRODUCT</th>
                          <th>ON HAND</th>
                          <th>THRESHOLD</th>
                          <th>STATUS</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.lowStock.slice(0, 5).map((p: Row) => (
                          <tr key={p.id}>
                            <td>
                              <ProductCell p={p} />
                            </td>
                            <td>
                              <strong>{p.quantity}</strong>{" "}
                              <span className="muted">{p.unit}</span>
                            </td>
                            <td>{p.reorderThreshold}</td>
                            <td>
                              <Badge
                                value={
                                  p.quantity === 0
                                    ? "out_of_stock"
                                    : "low_stock"
                                }
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <Empty
                      title="Your shelves are looking good"
                      text="No active products are below their reorder threshold."
                    />
                  )}
                </section>
                <section className="quick-panel">
                  <span className="eyebrow">A LITTLE MOMENTUM</span>
                  <h2>
                    Keep things
                    <br />
                    moving.
                  </h2>
                  <p>
                    The everyday tasks that keep your shelves ready for
                    tomorrow.
                  </p>
                  {canStock && (
                    <>
                      <button onClick={() => stockForm()}>
                        <span>
                          <Plus size={18} /> Record stock
                        </span>
                        <ArrowUpRight size={17} />
                      </button>
                      <button onClick={() => transferForm()}>
                        <span>
                          <ArrowLeftRight size={18} /> Transfer stock
                        </span>
                        <ArrowUpRight size={17} />
                      </button>
                    </>
                  )}
                  <button onClick={() => go("Barcode scanner")}>
                    <span>
                      <ScanLine size={18} /> Scan a barcode
                    </span>
                    <ArrowUpRight size={17} />
                  </button>
                </section>
              </div>
              <div className="overview-grid lower">
                <section className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Recent activity</h2>
                      <p>The latest changes across your locations</p>
                    </div>
                    <button
                      className="text-button"
                      onClick={() => go("Stock movements")}
                    >
                      All activity <ArrowUpRight size={15} />
                    </button>
                  </div>
                  <div className="activity-list">
                    {data.recentMovements.length ? (
                      data.recentMovements.slice(0, 5).map((m: Row) => (
                        <div className="activity" key={m.id}>
                          <span
                            className={
                              "activity-icon " + (m.delta < 0 ? "out" : "")
                            }
                          >
                            {m.delta < 0 ? (
                              <ArrowUpRight size={18} />
                            ) : (
                              <ArrowDownRight size={18} />
                            )}
                          </span>
                          <div>
                            <strong>{m.product.name}</strong>
                            <p>
                              {label(m.kind)} · {m.location.name}
                            </p>
                          </div>
                          <div className="activity-amount">
                            <strong>
                              {m.delta > 0 ? "+" : ""}
                              {m.delta}
                            </strong>
                            <small>{date(m.createdAt)}</small>
                          </div>
                        </div>
                      ))
                    ) : (
                      <Empty
                        title="A fresh start"
                        text="Stock movements will appear here as your team works."
                      />
                    )}
                  </div>
                </section>
                <section className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Sales pulse</h2>
                      <p>Recorded sales over the last 30 days</p>
                    </div>
                    <BarChart3 size={20} />
                  </div>
                  {data.salesTrend.length ? (
                    <>
                      <div className="sales-total">
                        {money(
                          data.salesTrend.reduce(
                            (s: number, r: Row) => s + r.revenue,
                            0,
                          ),
                        )}
                        <small>Recorded revenue</small>
                      </div>
                      <div className="bars">
                        {data.salesTrend.slice(-14).map((r: Row) => (
                          <div
                            key={r.date}
                            title={`${r.date}: ${money(r.revenue)}`}
                          >
                            <i
                              style={{
                                height: `${Math.max(5, (r.revenue / Math.max(...data.salesTrend.map((v: Row) => v.revenue), 1)) * 100)}%`,
                              }}
                            />
                            <small>{r.date.slice(8)}</small>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <Empty
                      title="Your next chapter starts here"
                      text="Record sales to see your store’s activity over time."
                    />
                  )}
                  <div className="integration-foot">
                    SMS: {data.integration.sms}{" "}
                    <span>Report storage: {data.integration.storage}</span>
                  </div>
                </section>
              </div>
            </>
          )}
          {["Products", "Suppliers", "Inventory", "Stock movements"].includes(
            page,
          ) && (
            <>
              <div className="toolbar">
                <div className="searchbox">
                  <Search size={17} />
                  <input
                    aria-label="Search records"
                    placeholder={
                      page === "Stock movements"
                        ? "Movement history"
                        : `Search ${page.toLowerCase()}…`
                    }
                    value={search}
                    disabled={page === "Stock movements"}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPageNumber(1);
                    }}
                  />
                </div>
                <div className="toolbar-actions">
                  {["Products", "Suppliers"].includes(page) && (
                    <select
                      aria-label="Filter active records"
                      value={filterActive}
                      onChange={(e) => {
                        setFilterActive(e.target.value);
                        setPageNumber(1);
                      }}
                    >
                      <option value="">All statuses</option>
                      <option value="true">Active</option>
                      <option value="false">Inactive</option>
                    </select>
                  )}
                  {page === "Products" && (
                    <select
                      aria-label="Sort products"
                      value={sort}
                      onChange={(e) => setSort(e.target.value)}
                    >
                      <option value="createdAt">Newest</option>
                      <option value="name">Name</option>
                      <option value="sku">SKU</option>
                    </select>
                  )}
                  {["Inventory", "Stock movements"].includes(page) && (
                    <select
                      aria-label="Filter location"
                      value={filterLocation}
                      onChange={(e) => {
                        setFilterLocation(e.target.value);
                        setPageNumber(1);
                      }}
                    >
                      <option value="">All locations</option>
                      {locations.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name}
                        </option>
                      ))}
                    </select>
                  )}
                  {canStock &&
                    ["Inventory", "Stock movements"].includes(page) && (
                      <>
                        <button
                          className="button secondary"
                          onClick={() => transferForm()}
                        >
                          <ArrowLeftRight size={16} /> Transfer
                        </button>
                        <button className="button" onClick={() => stockForm()}>
                          <Plus size={16} /> Record stock
                        </button>
                      </>
                    )}
                </div>
              </div>
              <section className="panel table-panel">
                <div className="panel-heading">
                  <h2>
                    {page} <span className="count">{data?.total || 0}</span>
                  </h2>
                  <span className="muted">
                    Persisted in your workspace database
                  </span>
                </div>
                {page === "Products" && (
                  <DataTable
                    heads={[
                      "Product",
                      "SKU / Barcode",
                      "Supplier",
                      "Cost / Price",
                      "Reorder / Target",
                      "Status",
                      "",
                    ]}
                    rows={rows}
                    render={(r) => (
                      <>
                        <td>
                          <ProductCell p={r} />
                        </td>
                        <td>
                          {r.sku}
                          <small className="cell-sub">{r.barcode}</small>
                        </td>
                        <td>
                          {r.suppliers?.map((s: Row) => s.name).join(", ") ||
                            "—"}
                        </td>
                        <td>
                          {money(r.cost)}
                          <small className="cell-sub">
                            Retail {money(r.price)}
                          </small>
                        </td>
                        <td>
                          {r.reorderThreshold} / {r.targetStock}
                        </td>
                        <td>
                          <Badge value={r.active ? "active" : "inactive"} />
                        </td>
                        <td>
                          {manager &&
                            actions(
                              () => editProduct(r),
                              () => remove("products/" + r.id, r.name),
                            )}
                        </td>
                      </>
                    )}
                  />
                )}
                {page === "Suppliers" && (
                  <DataTable
                    heads={[
                      "Supplier",
                      "Contact",
                      "Email / Phone",
                      "Status",
                      "",
                    ]}
                    rows={rows}
                    render={(r) => (
                      <>
                        <td>
                          <strong>{r.name}</strong>
                          <small className="cell-sub">
                            {r.address || "No address supplied"}
                          </small>
                        </td>
                        <td>{r.contactPerson || "—"}</td>
                        <td>
                          {r.email || "—"}
                          <small className="cell-sub">{r.phone}</small>
                        </td>
                        <td>
                          <Badge value={r.active ? "active" : "inactive"} />
                        </td>
                        <td>
                          {canPurchase &&
                            actions(
                              () => editSupplier(r),
                              () => remove("suppliers/" + r.id, r.name),
                            )}
                        </td>
                      </>
                    )}
                  />
                )}
                {page === "Inventory" && (
                  <DataTable
                    heads={["Product", "Location", "Available", "Unit", ""]}
                    rows={rows}
                    render={(r) => (
                      <>
                        <td>
                          <ProductCell p={r.product} />
                        </td>
                        <td>{r.location.name}</td>
                        <td>
                          <strong>{r.quantity}</strong>
                        </td>
                        <td>{r.product.unit}</td>
                        <td>
                          {canStock && (
                            <button
                              className="text-button"
                              onClick={() => stockForm(r.product)}
                            >
                              Record movement <ArrowUpRight size={15} />
                            </button>
                          )}
                        </td>
                      </>
                    )}
                  />
                )}
                {page === "Stock movements" && (
                  <DataTable
                    heads={[
                      "Product",
                      "Type",
                      "Location",
                      "Change",
                      "Balance after",
                      "Recorded by",
                      "When",
                    ]}
                    rows={rows}
                    render={(r) => (
                      <>
                        <td>
                          <ProductCell p={r.product} />
                          <small className="cell-sub">{r.reason}</small>
                        </td>
                        <td>
                          <Badge value={r.kind} />
                        </td>
                        <td>{r.location.name}</td>
                        <td className={r.delta < 0 ? "negative" : "positive"}>
                          {r.delta > 0 ? "+" : ""}
                          {r.delta}
                        </td>
                        <td>{r.balanceAfter}</td>
                        <td>{r.actor.name}</td>
                        <td>{date(r.createdAt)}</td>
                      </>
                    )}
                  />
                )}
                <div className="pagination">
                  <span>
                    Page {pageNumber} · {data?.total || 0} records
                  </span>
                  <div>
                    <button
                      className="button secondary"
                      disabled={pageNumber === 1}
                      onClick={() => setPageNumber((p) => p - 1)}
                    >
                      Previous
                    </button>
                    <button
                      className="button secondary"
                      disabled={
                        pageNumber * (data?.limit || 12) >= (data?.total || 0)
                      }
                      onClick={() => setPageNumber((p) => p + 1)}
                    >
                      Next
                    </button>
                  </div>
                </div>
              </section>
            </>
          )}
          {page === "Sales" && manager && (
            <section className="panel table-panel">
              <div className="panel-heading">
                <div>
                  <h2>Sales history</h2>
                  <p>
                    Each sale reduces stock and retains its original selling
                    price and the team member who processed it.
                  </p>
                </div>
              </div>
              <DataTable
                heads={[
                  "Sale",
                  "Product",
                  "Quantity sold",
                  "Price at sale",
                  "Total",
                  "Processed by",
                  "Date",
                ]}
                rows={rows}
                render={(r) => (
                  <>
                    <td>#{r.saleId}</td>
                    <td>
                      {r.productName}
                      <small className="cell-sub">Product #{r.productId}</small>
                    </td>
                    <td>{r.quantitySold}</td>
                    <td>{money(r.unitPriceAtSale)}</td>
                    <td>{money(r.quantitySold * r.unitPriceAtSale)}</td>
                    <td>User #{r.processedByUserId}</td>
                    <td>{date(r.saleDate)}</td>
                  </>
                )}
              />
              <div className="pagination">
                <span>Page {pageNumber}</span>
                <div>
                  <button
                    className="button secondary"
                    disabled={pageNumber === 1}
                    onClick={() => setPageNumber((p) => p - 1)}
                  >
                    Previous
                  </button>
                  <button
                    className="button secondary"
                    disabled={rows.length < 15}
                    onClick={() => setPageNumber((p) => p + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            </section>
          )}
          {page === "Barcode scanner" && (
            <Scanner
              api={api}
              onStock={stockForm}
              onTransfer={transferForm}
              onAudit={auditForm}
              canStock={canStock}
            />
          )}
          {page === "Purchase orders" && (
            <section className="panel table-panel">
              <DataTable
                heads={[
                  "Order",
                  "Supplier",
                  "Receiving location",
                  "Total",
                  "Status",
                  "",
                ]}
                rows={rows}
                render={(r) => (
                  <>
                    <td>
                      <strong>PO-{String(r.id).padStart(4, "0")}</strong>
                      <small className="cell-sub">
                        {r.automatic
                          ? "Automatic replenishment"
                          : "Manual order"}{" "}
                        · {date(r.createdAt)}
                      </small>
                    </td>
                    <td>{r.supplier.name}</td>
                    <td>{r.location.name}</td>
                    <td>{money(r.total)}</td>
                    <td>
                      <Badge value={r.status} />
                    </td>
                    <td>
                      <button
                        className="text-button"
                        onClick={() => setDetail(r)}
                      >
                        View order <ChevronRight size={15} />
                      </button>
                    </td>
                  </>
                )}
              />
            </section>
          )}
          {page === "Inventory audits" && (
            <section className="panel table-panel">
              <DataTable
                heads={["Audit", "Location", "Reason", "Items", "Status", ""]}
                rows={rows}
                render={(r) => (
                  <>
                    <td>
                      Audit #{r.id}
                      <small className="cell-sub">{date(r.createdAt)}</small>
                    </td>
                    <td>{r.location.name}</td>
                    <td>{r.reason}</td>
                    <td>{r.items.length}</td>
                    <td>
                      <Badge value={r.status} />
                    </td>
                    <td>
                      <button
                        className="text-button"
                        onClick={() => setDetail(r)}
                      >
                        Review <ChevronRight size={15} />
                      </button>
                    </td>
                  </>
                )}
              />
            </section>
          )}
          {page === "Alerts" && (
            <>
              <div className="section-actions">
                <span className="muted">
                  Alerts resolve automatically when stock recovers. Showing the
                  latest 100.
                </span>
                {canPurchase && (
                  <button
                    className="button"
                    onClick={() =>
                      execute(
                        () => api("alerts/scan", "POST"),
                        "Stock checked and pending notifications processed",
                      )
                    }
                  >
                    <RefreshCw size={16} /> Check stock now
                  </button>
                )}
              </div>
              <section className="panel table-panel">
                <DataTable
                  heads={[
                    "Product",
                    "On hand",
                    "Priority",
                    "Status",
                    "Updated",
                    "",
                  ]}
                  rows={rows}
                  render={(r) => (
                    <>
                      <td>
                        <ProductCell p={r.product} />
                      </td>
                      <td>{r.quantity}</td>
                      <td>
                        <Badge value={r.urgent ? "urgent" : "low_stock"} />
                      </td>
                      <td>
                        <Badge value={r.status} />
                      </td>
                      <td>{date(r.updatedAt)}</td>
                      <td>
                        {canPurchase && r.status === "open" && (
                          <button
                            className="button secondary"
                            onClick={() =>
                              execute(
                                () =>
                                  api(`alerts/${r.id}/acknowledge`, "PATCH"),
                                "Alert acknowledged",
                              )
                            }
                          >
                            Acknowledge
                          </button>
                        )}
                      </td>
                    </>
                  )}
                />
              </section>
              {manager && (
                <section className="panel table-panel section-gap">
                  <div className="panel-heading">
                    <div>
                      <h2>Notification history</h2>
                      <p>
                        Mock entries do not send SMS. Accepted means the
                        provider accepted the request.
                      </p>
                    </div>
                  </div>
                  <DataTable
                    heads={[
                      "Product",
                      "Recipient",
                      "Mode",
                      "Status",
                      "Detail",
                      "",
                    ]}
                    rows={notifications}
                    render={(r) => (
                      <>
                        <td>{r.alert.product.name}</td>
                        <td>{r.recipient}</td>
                        <td>{r.mode}</td>
                        <td>
                          <Badge value={r.status} />
                        </td>
                        <td>{r.detail}</td>
                        <td>
                          {["failed", "sending"].includes(r.status) && (
                            <button
                              className="button secondary"
                              onClick={() =>
                                execute(
                                  () =>
                                    api(`notifications/${r.id}/retry`, "POST"),
                                  "Retry processed",
                                )
                              }
                            >
                              Retry
                            </button>
                          )}
                        </td>
                      </>
                    )}
                  />
                </section>
              )}
            </>
          )}
          {page === "Reports" && (
            <>
              <div className="report-intro">
                <div>
                  <BarChart3 size={25} />
                  <h2>A clearer picture, on record.</h2>
                  <p>
                    Generate valuation, turnover, and movement reports.
                    Downloads include the calculation methodology and archive
                    status.
                  </p>
                </div>
                <button
                  className="button"
                  onClick={() =>
                    setModal({
                      title: "Generate inventory report",
                      fields: [
                        {
                          key: "kind",
                          label: "Report type",
                          type: "select",
                          options: ["valuation", "turnover", "audit"].map(
                            (s) => ({ value: s, label: label(s) }),
                          ),
                          required: true,
                        },
                        {
                          key: "from",
                          label: "From date",
                          type: "date",
                          required: true,
                        },
                        {
                          key: "to",
                          label: "To date",
                          type: "date",
                          required: true,
                        },
                        {
                          key: "locationId",
                          label: "Location (optional)",
                          type: "select",
                          options: opts(locations),
                        },
                      ],
                      initial: {
                        kind: "valuation",
                        from:
                          new Date()
                            .toLocaleDateString("en-CA", {
                              timeZone: "Asia/Manila",
                            })
                            .slice(0, 7) + "-01",
                        to: new Date().toLocaleDateString("en-CA", {
                          timeZone: "Asia/Manila",
                        }),
                      },
                      submit: (v) => api("reports", "POST", v),
                    })
                  }
                >
                  <Plus size={16} /> Generate report
                </button>
              </div>
              <section className="panel table-panel">
                <DataTable
                  heads={[
                    "Report",
                    "Period",
                    "Location",
                    "Closing value",
                    "Archive",
                    "",
                  ]}
                  rows={rows}
                  render={(r) => (
                    <>
                      <td>
                        <strong>{label(r.kind)}</strong>
                        <small className="cell-sub">{date(r.createdAt)}</small>
                      </td>
                      <td>
                        {r.from} → {r.to}
                      </td>
                      <td>{r.location?.name || "All locations"}</td>
                      <td>{money(r.summary.closingValue)}</td>
                      <td>
                        <Badge value={r.storage} />
                        <small className="cell-sub">{r.archiveError}</small>
                      </td>
                      <td>
                        <button
                          className="button secondary"
                          onClick={() =>
                            execute(async () => {
                              const blob = await api(
                                `reports/${r.id}/download`,
                                "GET",
                                undefined,
                                true,
                              );
                              const url = URL.createObjectURL(blob),
                                a = document.createElement("a");
                              a.href = url;
                              a.download = r.key;
                              a.click();
                              setTimeout(() => URL.revokeObjectURL(url), 1000);
                            }, "Report downloaded")
                          }
                        >
                          <Download size={15} /> Download
                        </button>
                      </td>
                    </>
                  )}
                />
              </section>
            </>
          )}
          {page === "Team" && manager && (
            <section className="panel table-panel">
              <DataTable
                heads={["Team member", "Email", "Role", "Status", ""]}
                rows={rows}
                render={(r) => (
                  <>
                    <td>
                      <strong>{r.name}</strong>
                    </td>
                    <td>{r.email}</td>
                    <td>{label(r.role)}</td>
                    <td>
                      <Badge value={r.active ? "active" : "inactive"} />
                    </td>
                    <td>
                      <button
                        className="text-button"
                        onClick={() =>
                          setModal({
                            title: "Update team member",
                            fields: [
                              { key: "name", label: "Name", required: true },
                              {
                                key: "role",
                                label: "Role",
                                type: "select",
                                options: ["manager", "purchasing", "clerk"].map(
                                  (s) => ({ value: s, label: label(s) }),
                                ),
                                required: true,
                              },
                              {
                                key: "active",
                                label: "Active account",
                                type: "checkbox",
                              },
                              {
                                key: "password",
                                label:
                                  "New password (optional; 12+ characters)",
                                type: "password",
                                help: "Leave blank to keep the current password.",
                              },
                            ],
                            initial: r,
                            submit: (v) => {
                              if (!v.password) delete v.password;
                              return api("users/" + r.id, "PATCH", v);
                            },
                          })
                        }
                      >
                        Edit access <SquarePen size={15} />
                      </button>
                    </td>
                  </>
                )}
              />
            </section>
          )}
          {page === "Settings" && manager && data && (
            <>
              <section className="panel settings-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Automation & integrations</h2>
                    <p>Choose how SmartShelf watches your inventory.</p>
                  </div>
                </div>
                <SettingsForm
                  data={data}
                  save={(v) =>
                    execute(
                      () => api("settings", "PUT", v),
                      "Workspace settings saved",
                    )
                  }
                />
              </section>
              <div className="overview-grid section-gap">
                {[
                  ["Locations", locations, "locations"],
                  ["Categories", categories, "categories"],
                ].map(([title, list, path]) => (
                  <section className="panel" key={title as string}>
                    <div className="panel-heading">
                      <h2>{title as string}</h2>
                      <button
                        className="button secondary"
                        onClick={() =>
                          setModal({
                            title: `Add ${path === "locations" ? "location" : "category"}`,
                            fields: [
                              { key: "name", label: "Name", required: true },
                              ...(path === "locations"
                                ? [
                                    {
                                      key: "kind",
                                      label: "Location type",
                                      type: "select",
                                      options: [
                                        "store",
                                        "warehouse",
                                        "shelf",
                                      ].map((s) => ({
                                        value: s,
                                        label: label(s),
                                      })),
                                    },
                                  ]
                                : []),
                            ],
                            submit: (v) => api(path as string, "POST", v),
                          })
                        }
                      >
                        <Plus size={15} /> Add
                      </button>
                    </div>
                    <div className="simple-list">
                      {(list as Row[]).map((r) => (
                        <div key={r.id}>
                          {r.name}
                          <span className="muted">{r.kind || "Category"}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </>
          )}
          <footer>
            SmartShelf <span>Thoughtful inventory. Everyday clarity.</span>
            <span>Gerald T. Cuario · ITEC 116</span>
          </footer>
        </main>
      </div>
      {toast && (
        <div role="status" className="toast">
          <Check size={18} />
          {toast}
        </div>
      )}
      {modal && (
        <FormModal
          modal={modal}
          products={products}
          close={() => setModal(null)}
          save={async (v) => {
            await modal.submit(v);
            setModal(null);
            notify("Saved successfully");
            await load();
            await lookups();
          }}
        />
      )}
      {detail && (
        <div className="modal-backdrop">
          <section className="modal large">
            <div className="modal-heading">
              <div>
                <span className="eyebrow">
                  {page === "Purchase orders"
                    ? "PURCHASING"
                    : "INVENTORY AUDIT"}
                </span>
                <h2>
                  {page === "Purchase orders"
                    ? `Purchase order #${detail.id}`
                    : `Audit #${detail.id}`}
                </h2>
              </div>
              <button
                className="icon-button"
                aria-label="Close details"
                onClick={() => setDetail(null)}
              >
                <X />
              </button>
            </div>
            <div className="detail-summary">
              <Badge value={detail.status} />
              <span>{detail.location.name}</span>
              <span>{detail.supplier?.name || detail.reason}</span>
            </div>
            <DataTable
              heads={
                page === "Purchase orders"
                  ? ["Product", "Ordered", "Received", "Unit cost"]
                  : ["Product", "Expected", "Counted", "Difference"]
              }
              rows={detail.items}
              render={(r) => (
                <>
                  <td>{r.product.name}</td>
                  <td>
                    {page === "Purchase orders" ? r.quantity : r.expected}
                  </td>
                  <td>{page === "Purchase orders" ? r.received : r.counted}</td>
                  <td>
                    {page === "Purchase orders"
                      ? money(r.unitCost)
                      : r.counted - r.expected}
                  </td>
                </>
              )}
            />
            <div className="modal-actions">
              {page === "Purchase orders" && (
                <>
                  {canPurchase && detail.status === "draft" && (
                    <>
                      <button
                        className="button secondary"
                        onClick={() => {
                          orderForm(detail);
                          setDetail(null);
                        }}
                      >
                        Edit draft
                      </button>
                      <button
                        className="button secondary danger"
                        onClick={() => {
                          remove(
                            "purchase-orders/" + detail.id,
                            "this draft order",
                          );
                          setDetail(null);
                        }}
                      >
                        Delete draft
                      </button>
                      <button
                        className="button"
                        onClick={() => {
                          execute(
                            () =>
                              api(
                                `purchase-orders/${detail.id}/status`,
                                "PATCH",
                                { status: "submitted" },
                              ),
                            "Order submitted",
                          );
                          setDetail(null);
                        }}
                      >
                        Submit order
                      </button>
                    </>
                  )}
                  {manager && detail.status === "submitted" && (
                    <button
                      className="button"
                      onClick={() => {
                        execute(
                          () =>
                            api(
                              `purchase-orders/${detail.id}/status`,
                              "PATCH",
                              { status: "approved" },
                            ),
                          "Order approved",
                        );
                        setDetail(null);
                      }}
                    >
                      Approve order
                    </button>
                  )}
                  {canPurchase &&
                    ["draft", "submitted", "approved"].includes(
                      detail.status,
                    ) && (
                      <button
                        className="button secondary danger"
                        onClick={() => {
                          if (confirm("Cancel this purchase order?")) {
                            execute(
                              () =>
                                api(
                                  `purchase-orders/${detail.id}/status`,
                                  "PATCH",
                                  { status: "cancelled" },
                                ),
                              "Order cancelled",
                            );
                            setDetail(null);
                          }
                        }}
                      >
                        Cancel order
                      </button>
                    )}
                  {canStock &&
                    ["approved", "partially_received"].includes(
                      detail.status,
                    ) && (
                      <button
                        className="button"
                        onClick={() => {
                          setModal({
                            title: "Receive purchase order",
                            fields: [],
                            lines: "receive",
                            order: detail,
                            initial: {
                              items: detail.items
                                .filter((i: Row) => i.received < i.quantity)
                                .map((i: Row) => ({
                                  itemId: i.id,
                                  quantity: i.quantity - i.received,
                                })),
                            },
                            submit: (v) =>
                              api(
                                `purchase-orders/${detail.id}/receipts`,
                                "POST",
                                { ...v, idempotencyKey: crypto.randomUUID() },
                              ),
                          });
                          setDetail(null);
                        }}
                      >
                        Receive items
                      </button>
                    )}
                  <button
                    className="button secondary"
                    onClick={() =>
                      execute(async () => {
                        const receipts = await api(
                          `purchase-orders/${detail.id}/receipts`,
                        );
                        setDetail({ ...detail, receipts });
                      }, "Receiving history loaded")
                    }
                  >
                    Receiving history
                  </button>
                </>
              )}
              {page === "Inventory audits" &&
                manager &&
                detail.status === "open" && (
                  <button
                    className="button"
                    onClick={() => {
                      if (
                        confirm(
                          "Post these counts as stock adjustments? Stock changes since counting will cause rejection.",
                        )
                      ) {
                        execute(
                          () => api(`audits/${detail.id}/post`, "POST"),
                          "Audit posted",
                        );
                        setDetail(null);
                      }
                    }}
                  >
                    Post adjustments
                  </button>
                )}
            </div>
            {detail.receipts && (
              <div className="receipt-history">
                <h3>Receiving history</h3>
                {detail.receipts.length ? (
                  detail.receipts.map((r: Row) => (
                    <div key={r.id}>
                      <strong>Receipt #{r.id}</strong> · {date(r.createdAt)} ·{" "}
                      {r.actor.name}
                      <p>
                        {r.items
                          .map(
                            (i: Row) =>
                              `${i.orderItem.product.name}: ${i.quantity}`,
                          )
                          .join(", ")}
                      </p>
                    </div>
                  ))
                ) : (
                  <p>No receipts yet.</p>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [visible, setVisible] = useState(false);
  return (
    <span className="password-field">
      <input {...props} type={visible ? "text" : "password"} />
      <button
        type="button"
        className="password-toggle"
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        disabled={props.disabled}
        onClick={() => setVisible((value) => !value)}
      >
        {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
      </button>
    </span>
  );
}
function Login({
  onLogin,
}: {
  onLogin: (email: string, password: string) => Promise<void>;
}) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <div className="login-page">
      <section className="login-story">
        <a className="brand">
          <div className="brand-icon">
            <Package size={28} />
          </div>
          <span>SmartShelf</span>
        </a>
        <div>
          <span className="eyebrow">
            A LITTLE CLARITY. A LOT OF POSSIBILITY.
          </span>
          <h1>
            Good things
            <br />
            start with
            <br />
            <em>better stock.</em>
          </h1>
          <p>
            Your products, people, and everyday operations.
            <br />
            Thoughtfully connected in one workspace.
          </p>
          <div className="shelf-art">
            <div />
            <div />
            <div />
            <div />
            <div />
          </div>
        </div>
        <small>RETAIL INVENTORY, REIMAGINED.</small>
      </section>
      <section className="login-form-wrap">
        <div className="login-form">
          <span className="eyebrow">YOUR WORKSPACE AWAITS</span>
          <h2>Welcome back.</h2>
          <p>Sign in to see what’s happening on your shelves.</p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setError("");
              const f = new FormData(e.currentTarget);
              try {
                await onLogin(
                  String(f.get("email")),
                  String(f.get("password")),
                );
              } catch (e) {
                setError((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <label>
              Email address
              <input
                name="email"
                type="email"
                autoComplete="username"
                placeholder="you@yourstore.com"
                required
              />
            </label>
            <label>
              Password
              <PasswordInput
                name="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                required
              />
            </label>
            {error && (
              <div role="alert" className="form-error">
                {error}
              </div>
            )}
            <button className="button" disabled={busy}>
              {busy ? "Signing in…" : "Sign in to SmartShelf"}
              <ArrowUpRight size={18} />
            </button>
          </form>
          <p className="login-help">
            <strong>Need an account?</strong> Ask your store manager to create
            your staff account, then sign in with the email and password they
            provide. If you cannot sign in, ask your manager to reset your password.
          </p>
          <div className="login-security">
            <span className="connection">
              <i /> Secure workspace
            </span>
            <span>SmartShelf · ITEC 116</span>
          </div>
        </div>
      </section>
    </div>
  );
}
function Stat({
  title,
  value,
  icon,
  note,
  warm = false,
}: {
  title: string;
  value: any;
  icon: React.ReactNode;
  note: string;
  warm?: boolean;
}) {
  return (
    <article className={"stat " + (warm ? "warm" : "")}>
      <div>
        <span>{title}</span>
        <i>{icon}</i>
      </div>
      <strong>{value}</strong>
      <p>
        <span className="stat-dot" />
        {note}
      </p>
    </article>
  );
}
function Badge({ value }: { value: string }) {
  return <span className={"badge badge-" + value}>{label(value)}</span>;
}
function ProductCell({ p }: { p: Row }) {
  return (
    <div className="product-cell">
      <span className="product-thumb">
        <Package size={19} />
      </span>
      <div>
        <strong>{p.name}</strong>
        <small>{p.category?.name || p.sku}</small>
      </div>
    </div>
  );
}
function Empty({
  title = "Nothing here yet",
  text = "Add your first record to get started.",
}: {
  title?: string;
  text?: string;
}) {
  return (
    <div className="empty">
      <div>
        <Package size={25} />
      </div>
      <strong>{title}</strong>
      <p>{text}</p>
    </div>
  );
}
function DataTable({
  heads,
  rows,
  render,
}: {
  heads: string[];
  rows: Row[];
  render: (r: Row) => React.ReactNode;
}) {
  return rows.length ? (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            {heads.map((h, i) => (
              <th key={i}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id || i}>{render(r)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <Empty />
  );
}
function FormModal({
  modal,
  products,
  close,
  save,
}: {
  modal: Modal;
  products: Row[];
  close: () => void;
  save: (v: Row) => Promise<void>;
}) {
  const [values, setValues] = useState<Row>(() => ({ ...modal.initial })),
    [lines, setLines] = useState<Row[]>(modal.initial?.items || []),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const change = (key: string, value: any) =>
    setValues((v) => ({ ...v, [key]: value }));
  const lineChange = (index: number, key: string, value: any) =>
    setLines((a) =>
      a.map((r, i) => (i === index ? { ...r, [key]: value } : r)),
    );
  return (
    <div className="modal-backdrop">
      <section
        className={"modal " + (modal.lines ? "large" : "")}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <div className="modal-heading">
          <div>
            <span className="eyebrow">WORKSPACE ACTION</span>
            <h2 id="modal-title">{modal.title}</h2>
          </div>
          <button
            className="icon-button"
            aria-label="Close form"
            onClick={close}
            disabled={busy}
          >
            <X />
          </button>
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setError("");
            setBusy(true);
            try {
              const result: Row = {};
              for (const f of modal.fields) {
                const v = values[f.key];
                if ((v !== undefined && v !== "") || f.type === "checkbox")
                  result[f.key] = f.type === "checkbox" ? Boolean(v) : v;
              }
              if (modal.lines) {
                if (!lines.length) throw new Error("Add at least one item");
                result.items = lines;
              }
              await save(result);
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="form-grid">
            {modal.fields.map((f) => (
              <label
                key={f.key}
                className={
                  f.type === "textarea"
                    ? "span-two"
                    : f.type === "checkbox"
                      ? "checkbox-label"
                      : ""
                }
              >
                {f.type === "checkbox" ? (
                  <>
                    <input
                      type="checkbox"
                      checked={Boolean(values[f.key])}
                      onChange={(e) => change(f.key, e.target.checked)}
                    />
                    {f.label}
                  </>
                ) : (
                  <>
                    {f.label}
                    {f.required && <span className="required"> *</span>}
                    {f.type === "select" || f.type === "multiselect" ? (
                      <select
                        required={f.required}
                        multiple={f.type === "multiselect"}
                        value={
                          values[f.key] ?? (f.type === "multiselect" ? [] : "")
                        }
                        onChange={(e) =>
                          change(
                            f.key,
                            f.type === "multiselect"
                              ? [...e.target.selectedOptions].map((o) =>
                                  Number(o.value),
                                )
                              : e.target.value === ""
                                ? ""
                                : f.options?.some(
                                      (o) => typeof o.value === "number",
                                    )
                                  ? Number(e.target.value)
                                  : e.target.value,
                          )
                        }
                      >
                        {f.type !== "multiselect" && (
                          <option value="">Select…</option>
                        )}
                        {f.options?.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    ) : f.type === "textarea" ? (
                      <textarea
                        value={values[f.key] || ""}
                        onChange={(e) => change(f.key, e.target.value)}
                      />
                    ) : f.type === "password" ? (
                      <PasswordInput
                        name={f.key}
                        required={f.required}
                        minLength={12}
                        maxLength={72}
                        autoComplete="new-password"
                        value={values[f.key] ?? ""}
                        onChange={(e) => change(f.key, e.target.value)}
                      />
                    ) : (
                      <input
                        required={f.required}
                        type={f.type || "text"}
                        min={f.min}
                        step={f.step || "1"}
                        value={values[f.key] ?? ""}
                        onChange={(e) =>
                          change(
                            f.key,
                            f.type === "number"
                              ? e.target.value === ""
                                ? ""
                                : Number(e.target.value)
                              : e.target.value,
                          )
                        }
                      />
                    )}
                  </>
                )}
                {f.help && <small>{f.help}</small>}
              </label>
            ))}
          </div>
          {modal.lines && (
            <div className="line-editor">
              <div className="section-actions">
                <h3>
                  {modal.lines === "receive"
                    ? "Quantities to receive"
                    : "Items"}
                </h3>
                {modal.lines !== "receive" && (
                  <button
                    type="button"
                    className="button secondary"
                    onClick={() =>
                      setLines((a) => [
                        ...a,
                        modal.lines === "order"
                          ? { productId: "", quantity: 1, unitCost: 0 }
                          : { productId: "", counted: 0 },
                      ])
                    }
                  >
                    <Plus size={15} /> Add item
                  </button>
                )}
              </div>
              {lines.map((r, i) => (
                <div className="line-row" key={i}>
                  {modal.lines === "receive" ? (
                    <strong>
                      {
                        modal.order?.items.find((x: Row) => x.id === r.itemId)
                          ?.product.name
                      }
                    </strong>
                  ) : (
                    <select
                      aria-label={`Product ${i + 1}`}
                      required
                      value={r.productId}
                      onChange={(e) => {
                        lineChange(i, "productId", Number(e.target.value));
                        if (modal.lines === "order")
                          lineChange(
                            i,
                            "unitCost",
                            Number(
                              products.find(
                                (p) => p.id === Number(e.target.value),
                              )?.cost || 0,
                            ),
                          );
                      }}
                    >
                      <option value="">Choose product</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} · {p.sku}
                        </option>
                      ))}
                    </select>
                  )}
                  <label>
                    {modal.lines === "audit" ? "Counted" : "Quantity"}
                    <input
                      aria-label={`Quantity ${i + 1}`}
                      type="number"
                      required
                      min={modal.lines === "audit" ? 0 : 1}
                      value={modal.lines === "audit" ? r.counted : r.quantity}
                      onChange={(e) =>
                        lineChange(
                          i,
                          modal.lines === "audit" ? "counted" : "quantity",
                          Number(e.target.value),
                        )
                      }
                    />
                  </label>
                  {modal.lines === "order" && (
                    <label>
                      Unit cost
                      <input
                        type="number"
                        aria-label={`Unit cost ${i + 1}`}
                        min="0"
                        step="0.01"
                        required
                        value={r.unitCost}
                        onChange={(e) =>
                          lineChange(i, "unitCost", Number(e.target.value))
                        }
                      />
                    </label>
                  )}
                  <button
                    type="button"
                    className="icon-button"
                    aria-label="Remove item"
                    onClick={() => setLines((a) => a.filter((_, j) => j !== i))}
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
              {!lines.length && (
                <p className="muted">
                  Add the products included in this operation.
                </p>
              )}
              {modal.lines === "order" && (
                <div className="line-total">
                  Order total{" "}
                  <strong>
                    {money(
                      lines.reduce((s, l) => s + l.quantity * l.unitCost, 0),
                    )}
                  </strong>
                </div>
              )}
            </div>
          )}
          {error && (
            <div role="alert" className="form-error">
              {error}
            </div>
          )}
          <div className="modal-actions">
            <button
              type="button"
              className="button secondary"
              onClick={close}
              disabled={busy}
            >
              Cancel
            </button>
            <button className="button" disabled={busy}>
              {busy ? "Saving…" : "Confirm & save"}
              <Check size={16} />
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
function SettingsForm({
  data,
  save,
}: {
  data: Row;
  save: (v: Row) => Promise<void>;
}) {
  const [s, setS] = useState({ ...data }),
    [busy, setBusy] = useState(false);
  return (
    <form
      className="settings-form"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await save({
            autoPurchaseOrders: s.autoPurchaseOrders,
            smsEnabled: s.smsEnabled,
            urgentAt: Number(s.urgentAt),
            recipients:
              typeof s.recipients === "string"
                ? s.recipients
                    .split(",")
                    .map((v: string) => v.trim())
                    .filter(Boolean)
                : s.recipients,
          });
        } finally {
          setBusy(false);
        }
      }}
    >
      <label className="toggle-row">
        <div>
          <strong>Automatic replenishment drafts</strong>
          <p>
            Create one draft order when stock is low and no active order exists.
            Orders are not sent to suppliers.
          </p>
        </div>
        <input
          type="checkbox"
          checked={s.autoPurchaseOrders}
          onChange={(e) => setS({ ...s, autoPurchaseOrders: e.target.checked })}
        />
      </label>
      <label className="toggle-row">
        <div>
          <strong>Urgent SMS notifications</strong>
          <p>
            Current mode: {data.smsMode}. Live sending requires server
            configuration.
          </p>
        </div>
        <input
          type="checkbox"
          checked={s.smsEnabled}
          onChange={(e) => setS({ ...s, smsEnabled: e.target.checked })}
        />
      </label>
      <div className="form-grid">
        <label>
          Urgent at or below this quantity
          <input
            type="number"
            min="0"
            value={s.urgentAt}
            onChange={(e) => setS({ ...s, urgentAt: e.target.value })}
          />
        </label>
        <label>
          SMS recipients (comma separated)
          <input
            placeholder="+639…"
            value={
              Array.isArray(s.recipients)
                ? s.recipients.join(", ")
                : s.recipients
            }
            onChange={(e) => setS({ ...s, recipients: e.target.value })}
          />
        </label>
      </div>
      <div className="setting-foot">
        <span>
          Business timezone: {data.timezone} · Report storage:{" "}
          {data.storageMode}
        </span>
        <button className="button" disabled={busy}>
          {busy ? "Saving…" : "Save settings"}
        </button>
      </div>
    </form>
  );
}
function Scanner({
  api,
  onStock,
  onTransfer,
  onAudit,
  canStock,
}: {
  api: (path: string) => Promise<any>;
  onStock: (p: Row) => void;
  onTransfer: (p: Row) => void;
  onAudit: (p: Row) => void;
  canStock: boolean;
}) {
  const [code, setCode] = useState(""),
    [product, setProduct] = useState<Row | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [camera, setCamera] = useState(false);
  const video = useRef<HTMLVideoElement>(null),
    stream = useRef<MediaStream | null>(null),
    timer = useRef<number | undefined>(undefined);
  const stop = useCallback(() => {
    clearTimeout(timer.current);
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setCamera(false);
  }, []);
  useEffect(() => () => stop(), [stop]);
  const lookup = async (value: string) => {
    setBusy(true);
    setError("");
    setProduct(null);
    try {
      setProduct(
        await api("products/barcode/" + encodeURIComponent(value.trim())),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const start = async () => {
    setError("");
    if (!(window as any).BarcodeDetector) {
      setError(
        "Camera barcode detection is unavailable in this browser. Use a handheld scanner or enter the barcode below.",
      );
      return;
    }
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      stream.current = media;
      setCamera(true);
      setTimeout(async () => {
        if (video.current) {
          video.current.srcObject = media;
          await video.current.play();
          const detector = new (window as any).BarcodeDetector({
            formats: ["ean_13", "ean_8", "code_128", "upc_a", "qr_code"],
          });
          const tick = async () => {
            if (!stream.current) return;
            try {
              const codes = await detector.detect(video.current);
              if (codes.length) {
                const value = codes[0].rawValue;
                setCode(value);
                stop();
                await lookup(value);
                return;
              }
            } catch {
              setError("Unable to read the camera. Try manual entry.");
              stop();
              return;
            }
            timer.current = window.setTimeout(tick, 350);
          };
          tick();
        }
      }, 100);
    } catch {
      stop();
      setError(
        "Camera access was denied or unavailable. You can still use manual entry or a handheld scanner.",
      );
    }
  };
  return (
    <div className="scanner-layout">
      <section className="panel scanner-panel">
        <span className="scanner-symbol">
          <ScanLine size={42} />
        </span>
        <h2>A quick scan. A clear answer.</h2>
        <p>
          Use your camera, a handheld scanner, or enter the barcode printed on
          your product.
        </p>
        {camera && (
          <div className="camera-preview">
            <video ref={video} muted playsInline />
            <button className="button secondary" onClick={stop}>
              Stop camera
            </button>
          </div>
        )}
        <button className="button secondary" onClick={start}>
          <Camera size={17} /> Open camera scanner
        </button>
        <div className="or-divider">or enter a barcode</div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            lookup(code);
          }}
        >
          <label>
            Barcode
            <input
              autoFocus
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Scan or type, then press Enter"
              required
            />
          </label>
          <button className="button" disabled={busy}>
            <Search size={16} />
            {busy ? "Finding…" : "Find product"}
          </button>
        </form>
        {error && (
          <div role="alert" className="form-error">
            {error}
          </div>
        )}
      </section>
      <section className="panel scan-result">
        {product ? (
          <>
            <span className="eyebrow">PRODUCT FOUND</span>
            <ProductCell p={product} />
            <div className="product-details">
              <div>
                Barcode<strong>{product.barcode}</strong>
              </div>
              <div>
                Unit<strong>{product.unit}</strong>
              </div>
              <div>
                Selling price<strong>{money(product.price)}</strong>
              </div>
            </div>
            <p>
              Choose your next step. Scanning alone does not change inventory.
            </p>
            {canStock && (
              <div className="scan-actions">
                <button className="button" onClick={() => onStock(product)}>
                  Record stock
                </button>
                <button
                  className="button secondary"
                  onClick={() => onTransfer(product)}
                >
                  Transfer
                </button>
                <button
                  className="button secondary"
                  onClick={() => onAudit(product)}
                >
                  Count in audit
                </button>
              </div>
            )}
          </>
        ) : (
          <Empty
            title="Ready when you are"
            text="Your scanned product and available actions will appear here."
          />
        )}
      </section>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
