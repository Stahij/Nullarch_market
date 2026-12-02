import { useEffect, useMemo, useState } from "react"
import type { FormEvent } from "react"
import { backendConfigured, sdk, storefrontConfigured } from "./lib/sdk"

type Variant = {
  id: string
  title?: string
  calculated_price?: {
    calculated_amount?: number
    currency_code?: string
  }
  prices?: Array<{ amount?: number; currency_code?: string }>
}

type Product = {
  id: string
  title: string
  subtitle?: string | null
  description?: string | null
  handle?: string
  thumbnail?: string | null
  images?: Array<{ url: string }>
  categories?: Array<{ id: string; name: string }>
  variants?: Variant[]
}

type Region = {
  id: string
  name: string
  currency_code?: string
  countries?: Array<{ iso_2?: string; display_name?: string }>
}

type Customer = {
  id: string
  email: string
  first_name?: string | null
  last_name?: string | null
}

type Order = {
  id: string
  display_id?: number
  created_at?: string
  status?: string
  fulfillment_status?: string
  payment_status?: string
  total?: number
  currency_code?: string
  items?: Array<{ title?: string; quantity?: number }>
}

type Cart = {
  id: string
  items?: Array<{
    id: string
    title?: string
    quantity: number
    thumbnail?: string
    unit_price?: number
    currency_code?: string
  }>
  total?: number
  currency_code?: string
}

type Tab = "catalog" | "favorites" | "cart" | "profile"

const api = sdk as any
const FAVORITES_KEY = "nullarch_market_favorites_v1"
const CART_KEY = "nullarch_market_cart_id_v1"

function readFavorites(): string[] {
  try {
    return JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]")
  } catch {
    return []
  }
}

function formatMoney(amount?: number, currency?: string) {
  if (amount == null || !currency) return "Цена уточняется"
  try {
    return new Intl.NumberFormat("ru-RU", {
      style: "currency",
      currency: currency.toUpperCase(),
      maximumFractionDigits: 2,
    }).format(amount)
  } catch {
    return `${amount} ${currency.toUpperCase()}`
  }
}

function productPrice(product: Product) {
  const variant = product.variants?.find((item) => item.calculated_price?.calculated_amount != null)
    ?? product.variants?.find((item) => item.prices?.[0]?.amount != null)
  const amount = variant?.calculated_price?.calculated_amount ?? variant?.prices?.[0]?.amount
  const currency = variant?.calculated_price?.currency_code ?? variant?.prices?.[0]?.currency_code
  return { amount, currency, variant }
}

function errorMessage(error: unknown) {
  if (error instanceof Error) return error.message
  return "Не удалось выполнить запрос. Проверь подключение и настройки API."
}

export default function App() {
  const [tab, setTab] = useState<Tab>("catalog")
  const [regions, setRegions] = useState<Region[]>([])
  const [region, setRegion] = useState<Region | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [loadingCatalog, setLoadingCatalog] = useState(false)
  const [catalogError, setCatalogError] = useState("")
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState("all")
  const [favorites, setFavorites] = useState<string[]>(readFavorites)
  const [wishlistError, setWishlistError] = useState("")
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [selectedVariantId, setSelectedVariantId] = useState("")
  const [cart, setCart] = useState<Cart | null>(null)
  const [cartBusy, setCartBusy] = useState(false)
  const [cartError, setCartError] = useState("")
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [orders, setOrders] = useState<Order[]>([])
  const [authMode, setAuthMode] = useState<"login" | "register">("login")
  const [authBusy, setAuthBusy] = useState(false)
  const [authMessage, setAuthMessage] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")

  useEffect(() => {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites))
  }, [favorites])

  useEffect(() => {
    if (!storefrontConfigured) {
      setCatalogError(
        backendConfigured
          ? "Добавь publishable API key для витрины в настройках окружения."
          : "Витрина ещё не подключена к backend. После развёртывания укажем URL API.",
      )
      return
    }

    let active = true
    async function loadRegions() {
      try {
        const result = await api.store.region.list()
        if (!active) return
        const available = (result.regions || []) as Region[]
        setRegions(available)
        setRegion((current) => current || available[0] || null)
      } catch (error) {
        if (active) setCatalogError(errorMessage(error))
      }
    }
    void loadRegions()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!storefrontConfigured || !region) return
    let active = true
    const regionId = region.id
    setLoadingCatalog(true)
    setCatalogError("")
    async function loadProducts() {
      try {
        const result = await api.store.product.list({
          limit: 48,
          region_id: regionId,
          fields: "*variants,*variants.calculated_price,*categories",
        })
        if (!active) return
        setProducts((result.products || []) as Product[])
      } catch (error) {
        if (active) setCatalogError(errorMessage(error))
      } finally {
        if (active) setLoadingCatalog(false)
      }
    }
    void loadProducts()
    return () => {
      active = false
    }
  }, [region?.id])

  useEffect(() => {
    if (!storefrontConfigured) return
    let active = true
    const savedCartId = localStorage.getItem(CART_KEY)
    if (!savedCartId) return
    api.store.cart.retrieve(savedCartId, {
      fields: "*items,*items.variant,*items.variant.calculated_price",
    }).then((result: { cart?: Cart }) => {
      if (active && result.cart) setCart(result.cart)
    }).catch(() => {
      localStorage.removeItem(CART_KEY)
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!storefrontConfigured) return
    let active = true
    api.store.customer.retrieve().then((result: { customer?: Customer }) => {
      if (active && result.customer) {
        setCustomer(result.customer)
        return api.store.customer.listOrders()
      }
      return null
    }).then((result: { orders?: Order[] } | null) => {
      if (active && result) setOrders(result.orders || [])
    }).catch(() => {
      // An unauthenticated visitor has no customer profile or order history.
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!customer || !storefrontConfigured) return
    let active = true
    async function syncWishlist() {
      try {
        const query = { ...(region ? { region_id: region.id } : {}), fields: "id" }
        const initial = await api.client.fetch("/store/wishlist", { method: "GET", query })
        const serverIds = (initial.products || []).map((product: { id: string }) => product.id)
        for (const id of readFavorites()) {
          if (!serverIds.includes(id)) {
            try {
              await api.client.fetch("/store/wishlist", {
                method: "POST",
                body: { reference: "product", reference_id: id },
              })
            } catch {
              // Ignore stale local product IDs; the final server list is authoritative.
            }
          }
        }
        const latest = await api.client.fetch("/store/wishlist", { method: "GET", query })
        if (active) {
          setFavorites((latest.products || []).map((product: { id: string }) => product.id))
          setWishlistError("")
        }
      } catch (error) {
        if (active) setWishlistError(errorMessage(error))
      }
    }
    void syncWishlist()
    return () => {
      active = false
    }
  }, [customer?.id, region?.id])

  const categories = useMemo(() => {
    const names = new Set<string>()
    products.forEach((product) => product.categories?.forEach((item) => names.add(item.name)))
    return Array.from(names)
  }, [products])

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return products.filter((product) => {
      const matchesCategory = category === "all" || product.categories?.some((item) => item.name === category)
      const text = `${product.title} ${product.subtitle || ""} ${product.description || ""}`.toLocaleLowerCase()
      return matchesCategory && (!query || text.includes(query))
    })
  }, [products, search, category])

  const favoriteProducts = products.filter((product) => favorites.includes(product.id))
  const cartCount = cart?.items?.reduce((sum, item) => sum + item.quantity, 0) || 0

  async function toggleFavorite(id: string) {
    const isSaved = favorites.includes(id)
    if (customer && storefrontConfigured) {
      try {
        if (isSaved) {
          await api.client.fetch(`/store/wishlist/product/${encodeURIComponent(id)}`, { method: "DELETE" })
        } else {
          await api.client.fetch("/store/wishlist", {
            method: "POST",
            body: { reference: "product", reference_id: id },
          })
        }
        setFavorites((current) => isSaved ? current.filter((item) => item !== id) : [...current, id])
        setWishlistError("")
      } catch (error) {
        setWishlistError(errorMessage(error))
      }
      return
    }
    setFavorites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  }

  function openProduct(product: Product) {
    setSelectedProduct(product)
    setSelectedVariantId(product.variants?.[0]?.id || "")
  }

  async function refreshCart(cartId: string) {
    const result = await api.store.cart.retrieve(cartId, {
      fields: "*items,*items.variant,*items.variant.calculated_price",
    })
    setCart(result.cart || null)
  }

  async function addToCart(product: Product, variantId?: string) {
    const variant = product.variants?.find((item) => item.id === (variantId || product.variants?.[0]?.id))
    if (!variant) {
      setCartError("У этого товара пока нет доступного варианта.")
      setTab("cart")
      return
    }
    if (!region) {
      setCartError("Сначала выбери регион магазина.")
      setTab("cart")
      return
    }
    setCartBusy(true)
    setCartError("")
    try {
      let cartId: string = cart?.id ?? localStorage.getItem(CART_KEY) ?? ""
      if (!cartId) {
        const created = await api.store.cart.create({ region_id: region.id })
        cartId = created.cart.id as string
        localStorage.setItem(CART_KEY, cartId)
      }
      await api.store.cart.createLineItem(cartId, { variant_id: variant.id, quantity: 1 })
      await refreshCart(cartId)
      setSelectedProduct(null)
      setTab("cart")
    } catch (error) {
      setCartError(errorMessage(error))
    } finally {
      setCartBusy(false)
    }
  }

  async function changeQuantity(itemId: string, quantity: number) {
    if (!cart) return
    setCartBusy(true)
    setCartError("")
    try {
      if (quantity <= 0) {
        await api.store.cart.deleteLineItem(cart.id, itemId)
      } else {
        await api.store.cart.updateLineItem(cart.id, itemId, { quantity })
      }
      await refreshCart(cart.id)
    } catch (error) {
      setCartError(errorMessage(error))
    } finally {
      setCartBusy(false)
    }
  }

  async function changeRegion(nextRegionId: string) {
    const next = regions.find((item) => item.id === nextRegionId) || null
    if (!next || next.id === region?.id) return
    setRegion(next)
    setCategory("all")
    setCart(null)
    localStorage.removeItem(CART_KEY)
    setCartError("Регион изменён. Корзина сброшена, чтобы пересчитать цены и доставку.")
  }

  async function submitAuth(event: FormEvent) {
    event.preventDefault()
    if (!email.trim() || !password) return
    setAuthBusy(true)
    setAuthMessage("")
    try {
      if (authMode === "register") {
        await api.auth.register("customer", "emailpass", { email, password })
        await api.store.customer.create({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          email: email.trim(),
        })
      }
      const loginResult = await api.auth.login("customer", "emailpass", {
        email: email.trim(),
        password,
      })
      if (typeof loginResult !== "string") {
        setAuthMessage("Для входа требуется дополнительное действие или подтверждение email. Проверь почту и повтори вход.")
        return
      }
      const result = await api.store.customer.retrieve()
      setCustomer(result.customer)
      const orderResult = await api.store.customer.listOrders()
      setOrders(orderResult.orders || [])
      setAuthMessage("Вход выполнен.")
    } catch (error) {
      setAuthMessage(errorMessage(error))
    } finally {
      setAuthBusy(false)
    }
  }

  async function logout() {
    await api.auth.logout()
    setCustomer(null)
    setOrders([])
    setAuthMessage("")
  }

  return (
    <div className="market-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="ambient ambient-three" />

      <header className="topbar">
        <button className="brand" onClick={() => setTab("catalog")} aria-label="Nullarch Market">
          <span className="brand-mark">N</span>
          <span>NULLARCH <em>MARKET</em></span>
        </button>
        <div className="region-wrap">
          <span className="region-dot" />
          <select
            aria-label="Регион и валюта"
            value={region?.id || ""}
            onChange={(event) => void changeRegion(event.target.value)}
            disabled={!regions.length}
          >
            {regions.length
              ? regions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} · {(item.currency_code || "").toUpperCase()}
                  </option>
                ))
              : <option value="">Регион магазина</option>}
          </select>
        </div>
      </header>

      <main className="main-content">
        {(tab === "catalog" || tab === "favorites") && (<>
        <section className="intro">
          <div className="eyebrow"><span /> INTERNATIONAL MARKETPLACE</div>
          <h1>Находи своё.<br /><span>Покупай свободно.</span></h1>
          <p>Товары от независимых продавцов. Региональные цены и получение — по настройкам магазина.</p>
        </section>

        <div className="search-row">
          <span className="search-icon">⌕</span>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Поиск товаров и брендов"
            aria-label="Поиск товаров"
          />
          {search && <button className="clear-search" onClick={() => setSearch("")}>×</button>}
        </div>

        <nav className="category-strip" aria-label="Категории товаров">
          <button className={category === "all" ? "category active" : "category"} onClick={() => setCategory("all")}>Все товары</button>
          {categories.map((name) => (
            <button key={name} className={category === name ? "category active" : "category"} onClick={() => setCategory(name)}>{name}</button>
          ))}
        </nav>

        {catalogError && (
          <div className="notice">
            <strong>Подключение витрины</strong>
            <p>{catalogError}</p>
            <small>Тестовые товары не подставляются: каталог будет показан из настоящих данных backend.</small>
          </div>
        )}

        <section className="section-head">
          <div>
            <div className="section-kicker">CATALOG</div>
            <h2>{tab === "favorites" ? "Избранное" : "Свежие находки"}</h2>
            {tab === "favorites" && <p className="form-footnote">{customer ? "Избранное синхронизируется с аккаунтом." : "Сохранено на этом устройстве. Войди в аккаунт, чтобы объединить избранное с wishlist."}</p>}
          </div>
          <span className="result-count">{loadingCatalog ? "Загрузка…" : visibleProducts.length + " товаров"}</span>
        </section>
        </>)}

        {tab === "catalog" && (
          <div className="product-grid">
            {visibleProducts.map((product) => {
              const price = productPrice(product)
              const image = product.thumbnail || product.images?.[0]?.url
              const isFavorite = favorites.includes(product.id)
              return (
                <article className="product-card" key={product.id}>
                  <div className="product-image" onClick={() => openProduct(product)}>
                    {image ? <img src={image} alt={product.title} loading="lazy" /> : <span className="image-placeholder">N</span>}
                    <button
                      className={isFavorite ? "favorite-toggle selected" : "favorite-toggle"}
                      onClick={(event) => { event.stopPropagation(); void toggleFavorite(product.id) }}
                      aria-label={isFavorite ? "Убрать из избранного" : "Добавить в избранное"}
                    >{isFavorite ? "♥" : "♡"}</button>
                  </div>
                  <div className="product-info">
                    <div className="product-title">{product.title}</div>
                    <div className="product-subtitle">{product.categories?.[0]?.name || "Маркетплейс"}</div>
                    <div className="product-bottom">
                      <strong>{formatMoney(price.amount, price.currency)}</strong>
                      <button className="add-button" disabled={cartBusy || !price.variant} onClick={() => void addToCart(product, price.variant?.id)} aria-label="Добавить в корзину">+</button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}

        {tab === "favorites" && wishlistError && <div className="inline-message">{wishlistError}. Избранное на устройстве сохранено.</div>}

        {tab === "favorites" && favoriteProducts.length === 0 && (
          <div className="empty-state catalog-empty">
            <div className="empty-symbol">♡</div>
            <h3>Пока ничего не сохранено</h3>
            <p>Нажми ♡ на товаре, чтобы добавить его в избранное на этом устройстве.</p>
          </div>
        )}

        {tab === "favorites" && favoriteProducts.length > 0 && (
          <div className="product-grid">
            {favoriteProducts.map((product) => {
              const price = productPrice(product)
              const image = product.thumbnail || product.images?.[0]?.url
              return (
                <article className="product-card" key={product.id}>
                  <div className="product-image" onClick={() => openProduct(product)}>
                    {image ? <img src={image} alt={product.title} loading="lazy" /> : <span className="image-placeholder">N</span>}
                  </div>
                  <div className="product-info">
                    <div className="product-title">{product.title}</div>
                    <div className="product-bottom">
                      <strong>{formatMoney(price.amount, price.currency)}</strong>
                      <button className="add-button" disabled={cartBusy || !price.variant} onClick={() => void addToCart(product, price.variant?.id)}>+</button>
                    </div>
                    <button className="text-action" onClick={() => void toggleFavorite(product.id)}>Убрать из избранного</button>
                  </div>
                </article>
              )
            })}
          </div>
        )}

        {tab === "cart" && (
          <section className="panel">
            <div className="panel-title-row">
              <div><div className="section-kicker">YOUR CART</div><h2>Корзина</h2></div>
              <span className="count-pill">{cartCount}</span>
            </div>
            {cartError && <div className="inline-message">{cartError}</div>}
            {!cart?.items?.length ? (
              <div className="empty-state">
                <div className="empty-symbol">◫</div>
                <h3>Корзина пока пуста</h3>
                <p>Добавь товар из каталога — он появится здесь из твоей настоящей корзины.</p>
                <button className="primary-button" onClick={() => setTab("catalog")}>Перейти в каталог</button>
              </div>
            ) : (
              <>
                <div className="cart-list">
                  {cart.items.map((item) => (
                    <div className="cart-item" key={item.id}>
                      {item.thumbnail ? <img src={item.thumbnail} alt="" /> : <div className="cart-thumb">N</div>}
                      <div className="cart-item-info">
                        <strong>{item.title || "Товар"}</strong>
                        <span>{formatMoney(item.unit_price, item.currency_code)}</span>
                        <div className="quantity-control">
                          <button disabled={cartBusy} onClick={() => void changeQuantity(item.id, item.quantity - 1)}>−</button>
                          <span>{item.quantity}</span>
                          <button disabled={cartBusy} onClick={() => void changeQuantity(item.id, item.quantity + 1)}>+</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="cart-total">
                  <span>Итого по корзине</span>
                  <strong>{formatMoney(cart.total, cart.currency_code)}</strong>
                </div>
                <div className="checkout-note">
                  Оплата и доставка появятся после подключения доступных для выбранного региона провайдеров. Заказ сейчас не имитируется.
                </div>
                <button className="primary-button full" disabled>Оформление пока не подключено</button>
              </>
            )}
          </section>
        )}

        {tab === "profile" && (
          <section className="panel">
            <div className="panel-title-row">
              <div><div className="section-kicker">ACCOUNT</div><h2>Профиль</h2></div>
              <span className="profile-mark">◎</span>
            </div>
            {customer ? (
              <>
                <div className="customer-card">
                  <div className="customer-avatar">{(customer.first_name || customer.email || "N").slice(0, 1).toUpperCase()}</div>
                  <div><strong>{[customer.first_name, customer.last_name].filter(Boolean).join(" ") || customer.email}</strong><span>{customer.email}</span></div>
                  <button className="text-action" onClick={() => void logout()}>Выйти</button>
                </div>
                <div className="section-head compact"><div><div className="section-kicker">ORDER HISTORY</div><h2>Мои заказы</h2></div></div>
                {orders.length ? orders.map((order) => (
                  <div className="order-card" key={order.id}>
                    <div className="order-top"><strong>Заказ #{order.display_id || order.id.slice(-6)}</strong><span>{order.status || "Статус обновляется"}</span></div>
                    <div className="order-meta">{order.created_at ? new Date(order.created_at).toLocaleDateString("ru-RU") : ""} · {order.fulfillment_status || "Доставка уточняется"}</div>
                    <div className="order-bottom"><span>{order.items?.reduce((sum, item) => sum + (item.quantity || 0), 0) || 0} товаров</span><strong>{formatMoney(order.total, order.currency_code)}</strong></div>
                  </div>
                )) : <div className="empty-state small"><h3>Заказов пока нет</h3><p>История появится после реального заказа.</p></div>}
              </>
            ) : (
              <form className="auth-form" onSubmit={(event) => void submitAuth(event)}>
                <div className="auth-switch">
                  <button type="button" className={authMode === "login" ? "active" : ""} onClick={() => { setAuthMode("login"); setAuthMessage("") }}>Вход</button>
                  <button type="button" className={authMode === "register" ? "active" : ""} onClick={() => { setAuthMode("register"); setAuthMessage("") }}>Регистрация</button>
                </div>
                {authMode === "register" && (
                  <div className="name-row">
                    <input value={firstName} onChange={(event) => setFirstName(event.target.value)} placeholder="Имя" required />
                    <input value={lastName} onChange={(event) => setLastName(event.target.value)} placeholder="Фамилия" required />
                  </div>
                )}
                <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required /></label>
                <label>Пароль<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={authMode === "login" ? "current-password" : "new-password"} minLength={8} required /></label>
                <button className="primary-button full" disabled={authBusy || !storefrontConfigured}>
                  {authBusy ? "Подождите…" : authMode === "login" ? "Войти в аккаунт" : "Создать аккаунт"}
                </button>
                {authMessage && <div className="inline-message">{authMessage}</div>}
                <p className="form-footnote">Вход и регистрация работают через backend. Данные профиля и история заказов не подменяются демонстрационными.</p>
              </form>
            )}
          </section>
        )}

        {!loadingCatalog && tab === "catalog" && storefrontConfigured && !catalogError && visibleProducts.length === 0 && (
          <div className="empty-state catalog-empty">
            <div className="empty-symbol">◇</div>
            <h3>{search ? "Ничего не найдено" : "Каталог пока пуст"}</h3>
            <p>{search ? "Попробуй изменить запрос." : "Когда продавцы добавят реальные товары, они появятся здесь."}</p>
          </div>
        )}
      </main>

      <nav className="bottom-nav" aria-label="Навигация">
        <button className={tab === "catalog" ? "nav-item active" : "nav-item"} onClick={() => setTab("catalog")}><span>◈</span>Каталог</button>
        <button className={tab === "favorites" ? "nav-item active" : "nav-item"} onClick={() => setTab("favorites")}><span>♡</span>Избранное{favorites.length > 0 && <b>{favorites.length}</b>}</button>
        <button className={tab === "cart" ? "nav-item active" : "nav-item"} onClick={() => setTab("cart")}><span>◫</span>Корзина{cartCount > 0 && <b>{cartCount}</b>}</button>
        <button className={tab === "profile" ? "nav-item active" : "nav-item"} onClick={() => setTab("profile")}><span>◎</span>Профиль</button>
      </nav>

      {selectedProduct && (
        <div className="sheet-backdrop" onClick={() => setSelectedProduct(null)}>
          <section className="product-sheet" onClick={(event) => event.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-image">
              {selectedProduct.thumbnail || selectedProduct.images?.[0]?.url
                ? <img src={selectedProduct.thumbnail || selectedProduct.images?.[0]?.url} alt={selectedProduct.title} />
                : <span>N</span>}
            </div>
            <div className="section-kicker">{selectedProduct.categories?.[0]?.name || "NULLARCH MARKET"}</div>
            <h2>{selectedProduct.title}</h2>
            {selectedProduct.subtitle && <p className="sheet-subtitle">{selectedProduct.subtitle}</p>}
            <strong className="sheet-price">{formatMoney(productPrice(selectedProduct).amount, productPrice(selectedProduct).currency)}</strong>
            {selectedProduct.variants && selectedProduct.variants.length > 1 && (
              <label className="variant-select">Вариант
                <select value={selectedVariantId} onChange={(event) => setSelectedVariantId(event.target.value)}>
                  {selectedProduct.variants.map((variant) => (
                    <option key={variant.id} value={variant.id}>{variant.title || "Вариант"} · {formatMoney(variant.calculated_price?.calculated_amount, variant.calculated_price?.currency_code)}</option>
                  ))}
                </select>
              </label>
            )}
            {selectedProduct.description && <p className="product-description">{selectedProduct.description}</p>}
            <button className="primary-button full" disabled={cartBusy || !selectedVariantId} onClick={() => void addToCart(selectedProduct, selectedVariantId)}>
              {cartBusy ? "Добавляем…" : "Добавить в корзину"}
            </button>
          </section>
        </div>
      )}
    </div>
  )
}
