import { PassThrough } from "node:stream";
import { createReadableStreamFromReadable } from "@react-router/node";
import { Link, Links, Meta, NavLink, Outlet, Scripts, ScrollRestoration, ServerRouter, UNSAFE_withComponentProps, UNSAFE_withErrorBoundaryProps, data, isRouteErrorResponse, useLocation, useNavigation, useSearchParams } from "react-router";
import { isbot } from "isbot";
import { renderToPipeableStream } from "react-dom/server";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import * as React from "react";
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowLeftRight, ArrowRight, ArrowUpRight, Banknote, Cable, Check, CreditCard, Dumbbell, Footprints, Glasses, LoaderCircle, Menu, Minus, Package, Plus, Search, ShieldCheck, Shirt, ShoppingBag, SlidersHorizontal, Star, Trash2, X } from "lucide-react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
// \0rolldown/runtime.js
var __defProp = Object.defineProperty;
var __exportAll = (all, flags) => {
	let target = Object.setPrototypeOf({}, null);
	for (var name in all) __defProp(target, name, {
		get: all[name],
		enumerable: true
	});
	if (!(flags & 1)) __defProp(target, Symbol.toStringTag, { value: "Module" });
	return flags & 2 ? target : Object.preventExtensions(target);
};
// node_modules/@react-router/dev/dist/config/defaults/entry.server.node.tsx
var entry_server_node_exports = /* @__PURE__ */ __exportAll({
	default: () => handleRequest,
	streamTimeout: () => streamTimeout
});
var streamTimeout = 5e3;
function handleRequest(request, responseStatusCode, responseHeaders, routerContext, loadContext) {
	if (request.method.toUpperCase() === "HEAD") return new Response(null, {
		status: responseStatusCode,
		headers: responseHeaders
	});
	return new Promise((resolve, reject) => {
		let shellRendered = false;
		let userAgent = request.headers.get("user-agent");
		let readyOption = userAgent && isbot(userAgent) || routerContext.isSpaMode ? "onAllReady" : "onShellReady";
		let timeoutId = setTimeout(() => abort(), 6e3);
		const { pipe, abort } = renderToPipeableStream(/* @__PURE__ */ jsx(ServerRouter, {
			context: routerContext,
			url: request.url
		}), {
			[readyOption]() {
				shellRendered = true;
				const body = new PassThrough({ final(callback) {
					clearTimeout(timeoutId);
					timeoutId = void 0;
					callback();
				} });
				const stream = createReadableStreamFromReadable(body);
				responseHeaders.set("Content-Type", "text/html");
				pipe(body);
				resolve(new Response(stream, {
					headers: responseHeaders,
					status: responseStatusCode
				}));
			},
			onShellError(error) {
				reject(error);
			},
			onError(error) {
				responseStatusCode = 500;
				if (shellRendered) console.error(error);
			}
		});
	});
}
// src/index.css?url
var src_default = "/assets/index-Dmdf4Gqk.css";
// src/lib/site-origin.server.ts
function siteOrigin(request) {
	return new URL(request.url).origin;
}
(/* @__PURE__ */ new Date()).toISOString();
// src/horizons-preview-scripts.tsx
function HorizonsPreviewScripts() {
	return null;
}
// src/api/ecommerce-api.ts
var CART_STORAGE_KEY = "ecommerce_cart";
function cartLineKey(line) {
	return `${line.productId}:${line.variantId}`;
}
var EcommerceTrackingEvent = /* @__PURE__ */ function(EcommerceTrackingEvent) {
	EcommerceTrackingEvent["ADD_TO_CART"] = "add_to_cart";
	EcommerceTrackingEvent["REMOVE_FROM_CART"] = "remove_from_cart";
	EcommerceTrackingEvent["VIEW_ITEM"] = "view_item";
	EcommerceTrackingEvent["BEGIN_CHECKOUT"] = "begin_checkout";
	return EcommerceTrackingEvent;
}({});
var EcommerceApiError = class extends Error {
	status;
	constructor(message, status = 500) {
		super(message);
		this.status = status;
	}
};
async function getProducts(_params) {
	return { products: [] };
}
async function getProductByHandle(_handle) {
	return null;
}
function toPriceUnits(cents) {
	return cents / 100;
}
function formatCurrency(cents, currency) {
	const code = currency?.code ?? "MXN";
	return new Intl.NumberFormat("es-MX", {
		style: "currency",
		currency: code
	}).format(cents / 100);
}
async function getProductQuantities(_ids) {
	return {};
}
async function initializeCheckout(_params) {
	return {};
}
async function getProductReviews(_productId) {
	return {
		reviews: [],
		averageRating: 0,
		totalCount: 0
	};
}
async function createProductReview(_productId, _data) {
	return {};
}
// src/hooks/use-ecommerce-cart.tsx
/**
* A cart line for a variant picked on a product page or card. Pass
* `donationAmountInCents` for a custom-amount donation; its placeholder price is
* never used.
*/
var cartLineFromVariant = ({ product, variant, quantity = 1, donationAmountInCents }) => ({
	productId: product.id,
	variantId: variant.id,
	title: product.title,
	...product.variants.length > 1 && variant.title ? { variantTitle: variant.title } : {},
	priceInCents: donationAmountInCents ?? variant.sale_price_in_cents ?? variant.price_in_cents,
	currencyInfo: variant.currency_info,
	image: variant.image_url || product.image || null,
	quantity: donationAmountInCents ? 1 : quantity,
	manageInventory: variant.manage_inventory,
	...donationAmountInCents ? { donationAmountInCents } : {}
});
var toTrackingItem = (line, quantity = line.quantity) => ({
	product: {
		id: line.productId,
		title: line.title
	},
	variant: {
		id: line.variantId,
		price_in_cents: line.priceInCents,
		currency_info: line.currencyInfo,
		...line.variantTitle ? { title: line.variantTitle } : {}
	},
	quantity
});
var reportCartEvent = (event, line, quantity = line.quantity) => {
	try {
		toTrackingItem(line, quantity);
	} catch {}
};
var readStoredLines = () => {
	try {
		const stored = JSON.parse(localStorage.getItem("ecommerce_cart") ?? "[]");
		return Array.isArray(stored) ? stored.filter((line) => line !== null && typeof line === "object" && typeof line.productId === "string" && typeof line.variantId === "string" && typeof line.title === "string" && Number.isFinite(line.priceInCents) && Number.isInteger(line.quantity) && line.quantity > 0) : [];
	} catch {
		return [];
	}
};
var CartContext = createContext(null);
/**
* One cart for the whole site, persisted in localStorage and kept in step across
* tabs. Mount it once in `src/root.tsx`, around everything `Layout` renders, so
* the header badge, product pages and the cart page share it:
*
*   <body><CartProvider>{children}</CartProvider>…</body>
*
* It reports `add_to_cart` and `remove_from_cart` itself. Product views and
* opening the cart are still the page's to report (see the ecommerce skill).
*/
function CartProvider({ children }) {
	const [lines, setLines] = useState([]);
	const [isLoading, setIsLoading] = useState(true);
	const linesRef = useRef(lines);
	const commit = useCallback((next) => {
		linesRef.current = next;
		try {
			localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
		} catch {}
		setLines(next);
	}, []);
	useEffect(() => {
		const stored = readStoredLines();
		linesRef.current = stored;
		setLines(stored);
		setIsLoading(false);
		const onStorage = (event) => {
			if (event.key === "ecommerce_cart" || event.key === null) {
				const next = readStoredLines();
				linesRef.current = next;
				setLines(next);
			}
		};
		window.addEventListener("storage", onStorage);
		return () => window.removeEventListener("storage", onStorage);
	}, []);
	const addLine = useCallback((newLine) => {
		const quantity = newLine.donationAmountInCents ? 1 : Math.max(1, Math.floor(newLine.quantity ?? 1));
		const line = {
			...newLine,
			quantity
		};
		const key = cartLineKey(line);
		const existing = linesRef.current.find((current) => cartLineKey(current) === key);
		if (existing && line.donationAmountInCents) return;
		const current = linesRef.current;
		commit(existing ? current.map((item) => cartLineKey(item) === key ? {
			...item,
			quantity: item.quantity + quantity
		} : item) : [...current, line]);
		reportCartEvent(EcommerceTrackingEvent.AddToCart, line, quantity);
	}, [commit]);
	const removeLine = useCallback((key) => {
		const line = linesRef.current.find((current) => cartLineKey(current) === key);
		if (!line) return;
		commit(linesRef.current.filter((item) => cartLineKey(item) !== key));
		reportCartEvent(EcommerceTrackingEvent.RemoveFromCart, line);
	}, [commit]);
	const setQuantity = useCallback((key, quantity) => {
		const line = linesRef.current.find((current) => cartLineKey(current) === key);
		const nextQuantity = Math.floor(quantity);
		if (!line || line.donationAmountInCents || nextQuantity === line.quantity) return;
		if (nextQuantity <= 0) {
			removeLine(key);
			return;
		}
		const delta = nextQuantity - line.quantity;
		commit(linesRef.current.map((item) => cartLineKey(item) === key ? {
			...item,
			quantity: nextQuantity
		} : item));
		reportCartEvent(delta > 0 ? EcommerceTrackingEvent.AddToCart : EcommerceTrackingEvent.RemoveFromCart, line, Math.abs(delta));
	}, [removeLine, commit]);
	const clear = useCallback(() => commit([]), [commit]);
	const value = useMemo(() => ({
		lines,
		isLoading,
		itemCount: lines.reduce((total, line) => total + line.quantity, 0),
		totalInCents: lines.reduce((total, line) => total + line.priceInCents * line.quantity, 0),
		currencyInfo: lines[0]?.currencyInfo ?? null,
		addLine,
		setQuantity,
		removeLine,
		clear
	}), [
		lines,
		isLoading,
		addLine,
		setQuantity,
		removeLine,
		clear
	]);
	return /* @__PURE__ */ jsx(CartContext.Provider, {
		value,
		children
	});
}
function useCart() {
	const cart = useContext(CartContext);
	if (!cart) throw new Error("useCart() needs <CartProvider> — mount it once in src/root.tsx");
	return cart;
}
// src/hooks/use-disclosure.ts
/**
* Open/close behaviour for anything that shows and hides a panel: a mobile menu,
* a dropdown, a drawer, a modal-like overlay, a "read more". It carries no markup
* or styling; spread the props onto the elements the site designs.
*
*   const menu = useDisclosure({ lockScroll: true });
*   <button type="button" {...menu.triggerProps} aria-label="Menu">…</button>
*   {menu.isOpen && <nav {...menu.panelProps}>…</nav>}
*
* Escape closes it and returns focus to the trigger; navigating closes it by
* default. For a list of independently opening items (an FAQ), give each item
* its own `useDisclosure` or use a native `<details>`.
*/
function useDisclosure({ isInitiallyOpen = false, closeOnNavigate = true, closeOnEscape = true, lockScroll = false } = {}) {
	const [isOpen, setIsOpen] = useState(isInitiallyOpen);
	const panelId = useId();
	const triggerRef = useRef(null);
	const { pathname } = useLocation();
	const previousPathname = useRef(pathname);
	const open = useCallback(() => setIsOpen(true), []);
	const close = useCallback(() => setIsOpen(false), []);
	const toggle = useCallback(() => setIsOpen((current) => !current), []);
	const setTriggerRef = useCallback((node) => {
		triggerRef.current = node;
	}, []);
	useEffect(() => {
		if (previousPathname.current === pathname) return;
		previousPathname.current = pathname;
		if (closeOnNavigate) setIsOpen(false);
	}, [pathname, closeOnNavigate]);
	useEffect(() => {
		if (!isOpen || !closeOnEscape) return;
		const onKeyDown = (event) => {
			if (event.key !== "Escape") return;
			setIsOpen(false);
			triggerRef.current?.focus();
		};
		document.addEventListener("keydown", onKeyDown);
		return () => document.removeEventListener("keydown", onKeyDown);
	}, [isOpen, closeOnEscape]);
	useEffect(() => {
		if (!isOpen || !lockScroll) return;
		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		return () => {
			document.body.style.overflow = previousOverflow;
		};
	}, [isOpen, lockScroll]);
	return {
		isOpen,
		open,
		close,
		toggle,
		triggerProps: {
			ref: setTriggerRef,
			onClick: toggle,
			"aria-expanded": isOpen,
			"aria-controls": panelId
		},
		panelProps: { id: panelId }
	};
}
// src/components/site-header.tsx
function SiteHeader() {
	const cart = useCart();
	const menu = useDisclosure({ closeOnNavigate: true });
	const navigation = useNavigation();
	return /* @__PURE__ */ jsxs("header", {
		className: "sticky top-0 z-30 bg-background/95 backdrop-blur-md",
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "bg-primary py-2 text-center text-[10px] tracking-[.12em] text-primary-foreground",
				children: "TU RUTINA. TU ESTILO. TU SIGUIENTE IMPULSO."
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "site-width flex h-[83px] items-center justify-between gap-6 border-b border-border/70",
				children: [
					/* @__PURE__ */ jsxs(Link, {
						to: "/",
						className: "flex items-center gap-2.5",
						"aria-label": "Impulso Market, inicio",
						children: [/* @__PURE__ */ jsx("span", {
							className: "flex h-9 w-9 items-center justify-center rounded-sm bg-primary text-primary-foreground",
							children: /* @__PURE__ */ jsx(ArrowUpRight, { size: 26 })
						}), /* @__PURE__ */ jsxs("span", {
							className: "text-[23px] font-extrabold leading-[.82] tracking-[-.06em]",
							children: ["impulso", /* @__PURE__ */ jsx("span", {
								className: "mt-1 block text-[9px] font-medium tracking-[.34em]",
								children: "MARKET"
							})]
						})]
					}),
					/* @__PURE__ */ jsxs("nav", {
						"aria-label": "Navegación principal",
						className: "hidden items-center gap-8 text-[12px] md:flex",
						children: [
							/* @__PURE__ */ jsx(NavLink, {
								to: "/",
								end: true,
								className: ({ isActive }) => isActive ? "text-primary" : "",
								children: "Inicio"
							}),
							/* @__PURE__ */ jsx(NavLink, {
								to: "/tienda",
								children: "Explorar tienda"
							}),
							/* @__PURE__ */ jsx(Link, {
								to: "/tienda?categoria=Proteínas",
								children: "Proteínas"
							}),
							/* @__PURE__ */ jsxs(Link, {
								to: "/#proximamente",
								children: ["Próximamente ", /* @__PURE__ */ jsx("span", { className: "ml-1 inline-block h-1.5 w-1.5 rounded-full bg-primary" })]
							})
						]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "flex items-center gap-4",
						children: [
							/* @__PURE__ */ jsx(Link, {
								to: "/tienda?buscar=1",
								"aria-label": "Buscar productos",
								className: "flex min-h-11 min-w-8 items-center justify-center",
								children: /* @__PURE__ */ jsx(Search, { size: 19 })
							}),
							/* @__PURE__ */ jsxs(Link, {
								to: "/carrito",
								className: "flex min-h-11 items-center gap-2 text-xs",
								"aria-label": `Carrito, ${cart.isLoading ? "cargando" : cart.lines.length + " productos"}`,
								children: [
									/* @__PURE__ */ jsx(ShoppingBag, { size: 19 }),
									/* @__PURE__ */ jsx("span", {
										className: "hidden lg:inline",
										children: "Mi carrito"
									}),
									/* @__PURE__ */ jsx("span", {
										className: "flex h-5 min-w-5 items-center justify-center rounded-full bg-secondary text-xs font-bold text-secondary-foreground",
										children: cart.isLoading ? "—" : cart.lines.length
									})
								]
							}),
							/* @__PURE__ */ jsx("button", {
								className: "flex h-11 w-8 items-center justify-center md:hidden",
								...menu.triggerProps,
								"aria-label": menu.isOpen ? "Cerrar menú" : "Abrir menú",
								children: menu.isOpen ? /* @__PURE__ */ jsx(X, { size: 22 }) : /* @__PURE__ */ jsx(Menu, { size: 22 })
							})
						]
					})
				]
			}),
			menu.isOpen && /* @__PURE__ */ jsxs("nav", {
				...menu.panelProps,
				"aria-label": "Menú móvil",
				className: "site-width flex flex-col gap-1 py-4 text-sm md:hidden",
				children: [
					/* @__PURE__ */ jsx(Link, {
						className: "py-3",
						to: "/",
						onClick: menu.close,
						children: "Inicio"
					}),
					/* @__PURE__ */ jsx(Link, {
						className: "py-3",
						to: "/tienda",
						onClick: menu.close,
						children: "Explorar tienda"
					}),
					/* @__PURE__ */ jsx(Link, {
						className: "py-3",
						to: "/tienda?categoria=Proteínas",
						onClick: menu.close,
						children: "Proteínas"
					}),
					/* @__PURE__ */ jsx(Link, {
						className: "py-3",
						to: "/#proximamente",
						onClick: menu.close,
						children: "Próximamente"
					})
				]
			}),
			navigation.state !== "idle" && /* @__PURE__ */ jsx("div", {
				className: "absolute bottom-0 h-0.5 w-full animate-pulse bg-primary",
				role: "status",
				"aria-label": "Cargando página"
			})
		]
	});
}
// src/lib/cookie-consent.ts
function openCookiePreferences() {}
// src/components/site-footer.tsx
function SiteFooter() {
	return /* @__PURE__ */ jsx("footer", {
		className: "site-footer py-12",
		children: /* @__PURE__ */ jsxs("div", {
			className: "site-width",
			children: [/* @__PURE__ */ jsxs("div", {
				className: "grid gap-10 border-b border-border pb-10 md:grid-cols-[2fr_1fr_1fr]",
				children: [
					/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsxs(Link, {
						to: "/",
						className: "flex items-center gap-2 text-2xl font-extrabold tracking-tight",
						children: [/* @__PURE__ */ jsx(ArrowUpRight, { size: 30 }), " impulso market"]
					}), /* @__PURE__ */ jsxs("p", {
						className: "mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground",
						children: [
							"Lo que necesitas hoy.",
							/* @__PURE__ */ jsx("br", {}),
							"Lo que vas a descubrir mañana."
						]
					})] }),
					/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h2", {
						className: "eyebrow mb-4",
						children: "Explora"
					}), /* @__PURE__ */ jsxs("div", {
						className: "flex flex-col gap-3 text-sm",
						children: [
							/* @__PURE__ */ jsx(Link, {
								to: "/tienda",
								children: "Todos los productos"
							}),
							/* @__PURE__ */ jsx(Link, {
								to: "/tienda?categoria=Proteínas",
								children: "Proteínas y deporte"
							}),
							/* @__PURE__ */ jsx(Link, {
								to: "/#proximamente",
								children: "Próximos lanzamientos"
							})
						]
					})] }),
					/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h2", {
						className: "eyebrow mb-4",
						children: "Tu compra"
					}), /* @__PURE__ */ jsxs("div", {
						className: "flex flex-col gap-3 text-sm",
						children: [
							/* @__PURE__ */ jsx(Link, {
								to: "/carrito",
								children: "Mi carrito"
							}),
							/* @__PURE__ */ jsx(Link, {
								to: "/#preguntas",
								children: "Pagos y preguntas"
							}),
							/* @__PURE__ */ jsx(Link, {
								to: "/informacion",
								children: "Información y privacidad"
							}),
							/* @__PURE__ */ jsx("button", {
								onClick: openCookiePreferences,
								className: "text-left",
								children: "Configurar cookies"
							})
						]
					})] })
				]
			}), /* @__PURE__ */ jsxs("div", {
				className: "flex flex-col justify-between gap-3 pt-6 text-[11px] text-muted-foreground sm:flex-row",
				children: [/* @__PURE__ */ jsx("p", { children: "© 2026 Impulso Market. Todos los derechos reservados." }), /* @__PURE__ */ jsx("p", { children: "Hecho para seguir tu ritmo. · Precios en MXN" })]
			})]
		})
	});
}
// src/hooks/use-cookie-banner.ts
function useCookieBanner() {
	return {
		isOpen: false,
		isCustomizing: false,
		choices: {
			analytics: false,
			marketing: false,
			platformAnalytics: false
		},
		rejectOptional: () => {},
		saveChoices: () => {},
		customize: () => {},
		acceptAll: () => {},
		setChoice: () => {}
	};
}
// src/components/cookie-banner.tsx
function CookieBanner() {
	const banner = useCookieBanner();
	if (!banner.isOpen) return null;
	return /* @__PURE__ */ jsxs("section", {
		role: "dialog",
		"aria-label": "Preferencias de cookies",
		className: "fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-[1100px] rounded-md border border-border bg-background p-5 shadow-xl",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "flex flex-col gap-5 lg:flex-row lg:items-center",
			children: [/* @__PURE__ */ jsxs("div", {
				className: "flex-1",
				children: [/* @__PURE__ */ jsx("h2", {
					className: "mb-1 text-sm font-semibold",
					children: "Tú eliges tus cookies"
				}), /* @__PURE__ */ jsx("p", {
					className: "max-w-xl text-xs leading-relaxed text-muted-foreground",
					children: "Usamos cookies necesarias para la tienda. Con tu permiso, también medimos visitas y mejoramos tu experiencia."
				})]
			}), /* @__PURE__ */ jsxs("div", {
				className: "flex flex-wrap gap-2",
				children: [
					/* @__PURE__ */ jsx("button", {
						className: "outline-button !min-h-10 !px-3 !py-2 !text-xs",
						onClick: banner.rejectOptional,
						children: "Rechazar opcionales"
					}),
					/* @__PURE__ */ jsx("button", {
						className: "outline-button !min-h-10 !px-3 !py-2 !text-xs",
						onClick: banner.isCustomizing ? banner.saveChoices : banner.customize,
						children: banner.isCustomizing ? "Guardar preferencias" : "Personalizar"
					}),
					/* @__PURE__ */ jsx("button", {
						className: "primary-button !min-h-10 !px-3 !py-2 !text-xs",
						onClick: banner.acceptAll,
						children: "Aceptar todas"
					})
				]
			})]
		}), banner.isCustomizing && /* @__PURE__ */ jsxs("fieldset", {
			className: "mt-5 grid gap-4 border-t border-border pt-4 sm:grid-cols-3",
			children: [/* @__PURE__ */ jsx("legend", {
				className: "sr-only",
				children: "Cookies opcionales"
			}), [
				{
					key: "analytics",
					title: "Analítica",
					text: "Estadísticas de visitas de nuestra tienda."
				},
				{
					key: "marketing",
					title: "Marketing",
					text: "Medición de anuncios y publicidad personalizada."
				},
				{
					key: "platformAnalytics",
					title: "Analítica de la plataforma",
					text: "Hostinger usa Amplitude para mejorar la tienda y el pago sin identificarte directamente."
				}
			].map((item) => /* @__PURE__ */ jsxs("label", {
				className: "flex items-start gap-3 text-xs",
				children: [/* @__PURE__ */ jsx("input", {
					type: "checkbox",
					className: "mt-1 h-4 w-4 accent-primary",
					checked: banner.choices[item.key],
					onChange: (event) => banner.setChoice(item.key, event.target.checked)
				}), /* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("strong", {
					className: "block mb-1",
					children: item.title
				}), /* @__PURE__ */ jsx("span", {
					className: "text-muted-foreground",
					children: item.text
				})] })]
			}, item.key))]
		})]
	});
}
// src/root.tsx
var root_exports = /* @__PURE__ */ __exportAll({
	ErrorBoundary: () => ErrorBoundary,
	Layout: () => Layout,
	default: () => root_default,
	headers: () => headers,
	links: () => links,
	loader: () => loader$5
});
var links = () => [
	{
		rel: "stylesheet",
		href: src_default,
		precedence: "default"
	},
	{
		rel: "icon",
		href: "/favicon.png",
		type: "image/png"
	},
	{
		rel: "preconnect",
		href: "https://fonts.googleapis.com"
	},
	{
		rel: "preconnect",
		href: "https://fonts.gstatic.com",
		crossOrigin: "anonymous"
	},
	{
		rel: "stylesheet",
		href: "https://fonts.googleapis.com/css2?family=Archivo:wght@300;400;500;600;650;700;800;900&display=swap"
	}
];
/**
* Publishes the site's public origin, which `seo()` reads to build canonical and
* `og:url` tags, and advertises the sitemap (and llms.txt, when AI readiness is
* on) to crawlers that read response headers rather than HTML.
*
* A `meta` export can only reach server data through `matches`, and the `headers`
* export cannot see loader data at all, so both have to travel this way.
*/
function loader$5({ request }) {
	const origin = siteOrigin(request);
	return data({ origin }, { headers: { Link: [`<${origin}/sitemap.xml>; rel="sitemap"; type="application/xml"`, ...[]].join(", ") } });
}
/**
* A page route that exports `headers` replaces this one, so merge `parentHeaders`
* there rather than returning only that route's own headers.
*/
function headers({ loaderHeaders }) {
	return loaderHeaders;
}
function Layout({ children }) {
	return /* @__PURE__ */ jsxs("html", {
		lang: "es-MX",
		suppressHydrationWarning: true,
		children: [/* @__PURE__ */ jsxs("head", { children: [
			/* @__PURE__ */ jsx("meta", { charSet: "utf-8" }),
			/* @__PURE__ */ jsx("meta", {
				name: "viewport",
				content: "width=device-width, initial-scale=1"
			}),
			/* @__PURE__ */ jsx(Meta, {}),
			/* @__PURE__ */ jsx(Links, {}),
			/* @__PURE__ */ jsx(HorizonsPreviewScripts, {})
		] }), /* @__PURE__ */ jsxs("body", {
			suppressHydrationWarning: true,
			children: [
				/* @__PURE__ */ jsxs(CartProvider, { children: [/* @__PURE__ */ jsx("div", {
					id: "root",
					children
				}), /* @__PURE__ */ jsx(CookieBanner, {})] }),
				/* @__PURE__ */ jsx(ScrollRestoration, {}),
				/* @__PURE__ */ jsx(Scripts, {})
			]
		})]
	});
}
var root_default = UNSAFE_withComponentProps(function App() {
	return /* @__PURE__ */ jsxs(Fragment, { children: [
		/* @__PURE__ */ jsx(SiteHeader, {}),
		/* @__PURE__ */ jsx(Outlet, {}),
		/* @__PURE__ */ jsx(SiteFooter, {})
	] });
});
var ErrorBoundary = UNSAFE_withErrorBoundaryProps(function ErrorBoundary({ error }) {
	isRouteErrorResponse(error) && error.status;
	let message = "Algo no salió bien";
	let details = "Ocurrió un error inesperado.";
	if (isRouteErrorResponse(error)) {
		message = error.status === 404 ? "404" : "Error";
		details = error.status === 404 ? "No encontramos la página que buscas." : details;
	}
	return /* @__PURE__ */ jsxs("main", { children: [/* @__PURE__ */ jsx("h1", { children: message }), /* @__PURE__ */ jsx("p", { children: details })] });
});
// src/lib/seo.ts
function seo(_routeArgs, options) {
	return [{ title: options.title }, ...options.description ? [{
		name: "description",
		content: options.description
	}] : []];
}
function siteOriginFrom(_matches) {
	return "";
}
function absoluteUrl(path, origin = "") {
	if (!path) return origin;
	if (path.startsWith("http")) return path;
	return `${origin}${path.startsWith("/") ? path : `/${path}`}`;
}
// src/constants/store.ts
var HERO_IMAGE = "https://images.hostinger.com/f91a4c8b-1e37-49ae-9f4a-7ee50f10e0ee/664d0488-b384-4e83-9be4-e0b345571a4f.png";
var HERO_SRCSET = `${HERO_IMAGE}?width=375 375w, ${HERO_IMAGE}?width=768 768w, ${HERO_IMAGE}?width=1024 1024w, ${HERO_IMAGE}?width=1440 1440w, ${HERO_IMAGE} 1472w`;
var PAYMENT_NOTICE = "Los pagos todavía no están habilitados. Estamos preparando las opciones de tarjeta, efectivo y transferencia.";
var CATEGORIES = [
	"Proteínas",
	"Ropa",
	"Tecnología",
	"Accesorios",
	"Tenis"
];
// src/components/home/hero.tsx
function Hero() {
	return /* @__PURE__ */ jsxs("section", {
		className: "site-width pb-10 pt-12 md:pt-16",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "entry-reveal mb-9 grid items-end gap-7 md:grid-cols-[1.5fr_1fr]",
				children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsxs("p", {
					className: "eyebrow mb-5 flex items-center gap-2",
					children: [/* @__PURE__ */ jsx("span", { className: "h-1.5 w-1.5 rounded-full bg-primary" }), " UNA TIENDA. MUCHAS POSIBILIDADES."]
				}), /* @__PURE__ */ jsxs("h1", {
					className: "text-[clamp(48px,6.7vw,96px)] font-extrabold leading-[.97] tracking-[-.065em]",
					children: [
						"Dale impulso",
						/* @__PURE__ */ jsx("br", {}),
						"a tu ",
						/* @__PURE__ */ jsx("span", {
							className: "font-extrabold text-primary",
							children: "día a día."
						})
					]
				})] }), /* @__PURE__ */ jsxs("div", {
					className: "pb-1 md:pl-8",
					children: [/* @__PURE__ */ jsx("p", {
						className: "mb-6 max-w-[330px] text-[15px] leading-7 text-muted-foreground",
						children: "Nutrición, estilo y esos pequeños hallazgos que hacen la diferencia. Todo en un mismo lugar."
					}), /* @__PURE__ */ jsxs(Link, {
						to: "/tienda",
						className: "primary-button",
						children: ["Explorar la tienda ", /* @__PURE__ */ jsx(ArrowUpRight, { size: 18 })]
					})]
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "hero-media bracket-frame entry-reveal relative overflow-hidden rounded-lg bg-muted",
				style: { animationDelay: "100ms" },
				children: [
					/* @__PURE__ */ jsx("img", {
						src: HERO_IMAGE,
						srcSet: HERO_SRCSET,
						sizes: "(min-width: 1536px) 1440px, 94vw",
						alt: "Proteína, ropa, tenis y accesorios para acompañar tu día",
						fetchPriority: "high",
						className: "h-[240px] w-full object-cover sm:h-[300px] md:h-[330px]"
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "absolute bottom-7 left-7 max-w-[160px] text-[#36444d]",
						children: [/* @__PURE__ */ jsx("p", {
							className: "eyebrow text-[9px]",
							children: "LA SELECCIÓN IMPULSO"
						}), /* @__PURE__ */ jsxs("p", {
							className: "mt-2 text-[22px] font-medium leading-tight tracking-tight",
							children: [
								"Encuentra tu",
								/* @__PURE__ */ jsx("br", {}),
								"siguiente favorito."
							]
						})]
					}),
					/* @__PURE__ */ jsx("span", {
						className: "absolute right-7 top-6 text-[10px] tracking-widest text-[#36444d]",
						children: "EST. 2026"
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "mt-4 flex items-center justify-between text-[10px] text-muted-foreground",
				children: [/* @__PURE__ */ jsx("p", { children: "PARA ENTRENAR. PARA SALIR. PARA TODOS LOS DÍAS." }), /* @__PURE__ */ jsxs("a", {
					href: "#seleccion",
					className: "flex items-center gap-2",
					children: ["Descubre más ", /* @__PURE__ */ jsx(ArrowDown, { size: 13 })]
				})]
			})
		]
	});
}
// src/components/home/category-rail.tsx
var categories = [
	{
		title: "Proteínas",
		sub: "Tu rutina, bien acompañada",
		icon: Dumbbell
	},
	{
		title: "Ropa",
		sub: "Estilo que se mueve contigo",
		icon: Shirt
	},
	{
		title: "Tecnología",
		sub: "Conecta con lo práctico",
		icon: Cable
	},
	{
		title: "Accesorios",
		sub: "Los detalles cuentan",
		icon: Glasses
	},
	{
		title: "Tenis",
		sub: "Tu siguiente paso",
		icon: Footprints
	}
];
function CategoryRail() {
	return /* @__PURE__ */ jsx("section", {
		className: "site-width border-y border-border/70 py-6",
		"aria-label": "Comprar por categoría",
		children: /* @__PURE__ */ jsx("div", {
			className: "grid grid-cols-2 gap-y-6 md:grid-cols-5",
			children: categories.map(({ title, sub, icon: Icon }, i) => /* @__PURE__ */ jsxs(Link, {
				to: `/tienda?categoria=${encodeURIComponent(title)}`,
				className: `group flex flex-col gap-3 px-4 first:pl-0 md:border-r md:border-border/70 ${i === 4 ? "md:border-r-0" : ""}`,
				children: [/* @__PURE__ */ jsxs("div", {
					className: "flex items-center justify-between pr-3",
					children: [/* @__PURE__ */ jsx("span", {
						className: "flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary",
						children: /* @__PURE__ */ jsx(Icon, {
							size: 23,
							strokeWidth: 1.6
						})
					}), /* @__PURE__ */ jsx(ArrowUpRight, {
						size: 14,
						className: "text-muted-foreground transition-transform group-hover:-translate-y-1 group-hover:translate-x-1"
					})]
				}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h2", {
					className: "text-sm font-semibold",
					children: title
				}), /* @__PURE__ */ jsx("p", {
					className: "mt-1 text-[10px] text-muted-foreground",
					children: sub
				})] })]
			}, title))
		})
	});
}
// src/lib/product-category.ts
function productCategory(product) {
	const title = product.title.toLowerCase();
	if (/proteína|proteina|whey|shaker|creatina/.test(title)) return "Proteínas";
	if (/playera|ropa|sudadera|camiseta|pantalón/.test(title)) return "Ropa";
	if (/cargador|usb|tecnolog|audífono|cable/.test(title)) return "Tecnología";
	if (/tenis|zapato|sneaker/.test(title)) return "Tenis";
	return "Accesorios";
}
// src/components/product-card.tsx
function ProductCard({ product }) {
	const { addLine, isLoading, lines } = useCart();
	const [added, setAdded] = useState(false);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const quickAdd = product.variants.length === 1 && !product.options.length && !product.variants[0]?.donation && product.type.value !== "booking" && !product.custom_fields.length;
	async function add() {
		if (busy || isLoading) return;
		setBusy(true);
		setError("");
		setAdded(false);
		try {
			const variant = product.variants[0];
			if (!product.purchasable || !variant) {
				setError("Este producto no está disponible ahora.");
				return;
			}
			if (!quickAdd) {
				setError("Abre el producto para elegir sus opciones.");
				return;
			}
			if (variant.manage_inventory === true) {
				const available = (await getProductQuantities({
					fields: "inventory_quantity",
					product_ids: [product.id]
				})).variants.find((item) => item.id === variant.id)?.inventory_quantity ?? variant.inventory_quantity ?? 0;
				if ((lines.find((line) => line.variantId === variant.id)?.quantity ?? 0) + 1 > available) {
					setError(available > 0 ? "Ya tienes las unidades disponibles en tu carrito." : "Sin existencias por el momento.");
					return;
				}
			}
			addLine(cartLineFromVariant({
				product,
				variant
			}));
			setAdded(true);
		} catch {
			setError("No pudimos agregarlo. Inténtalo de nuevo.");
		} finally {
			setBusy(false);
		}
	}
	return /* @__PURE__ */ jsxs("article", {
		className: "product-card relative",
		children: [
			/* @__PURE__ */ jsxs(Link, {
				className: "product-image relative block",
				to: `/producto/${product.url_handle}`,
				"aria-label": `Ver ${product.title}`,
				children: [product.image ? /* @__PURE__ */ jsx("img", {
					src: product.image,
					alt: product.title,
					loading: "lazy"
				}) : /* @__PURE__ */ jsx("div", {
					className: "flex h-full items-center justify-center text-muted-foreground",
					children: /* @__PURE__ */ jsx(Package, {
						size: 48,
						strokeWidth: 1
					})
				}), /* @__PURE__ */ jsx("span", {
					className: "absolute left-3 top-3 rounded-md bg-background/95 px-2 py-1.5 text-[10px] font-medium",
					children: product.ribbon_text || productCategory(product)
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "mt-4",
				children: [
					/* @__PURE__ */ jsx(Link, {
						to: `/producto/${product.url_handle}`,
						className: "text-sm font-semibold",
						children: product.title
					}),
					/* @__PURE__ */ jsx("p", {
						className: "mb-4 mt-2 text-sm font-semibold text-primary",
						children: product.variants.length > 0 && product.variants.every((variant) => variant.donation) ? "Elige tu aportación" : product.price_formatted || formatCurrency(product.price_in_cents, product.currency_info)
					}),
					quickAdd ? /* @__PURE__ */ jsxs("button", {
						type: "button",
						className: "product-add-button",
						"aria-label": `Agregar ${product.title} al carrito`,
						disabled: isLoading || busy || !product.purchasable,
						"aria-busy": busy,
						onClick: add,
						children: [busy ? /* @__PURE__ */ jsx(LoaderCircle, {
							size: 16,
							className: "animate-spin"
						}) : added ? /* @__PURE__ */ jsx(Check, { size: 16 }) : /* @__PURE__ */ jsx(Plus, { size: 16 }), /* @__PURE__ */ jsx("span", { children: busy ? "Agregando…" : added ? "Agregar otro" : !product.purchasable ? "No disponible" : "Agregar al carrito" })]
					}) : /* @__PURE__ */ jsxs(Link, {
						to: `/producto/${product.url_handle}`,
						className: "product-add-button",
						children: [product.type.value === "booking" ? "Ver horarios" : "Elegir opciones", /* @__PURE__ */ jsx(ArrowUpRight, { size: 16 })]
					})
				]
			}),
			added && /* @__PURE__ */ jsxs("p", {
				className: "mt-3 text-xs text-primary",
				role: "status",
				children: ["Agregado. ", /* @__PURE__ */ jsx(Link, {
					to: "/carrito",
					className: "font-semibold underline",
					children: "Ver carrito"
				})]
			}),
			error && /* @__PURE__ */ jsxs("p", {
				className: "mt-3 text-xs text-destructive",
				role: "alert",
				children: [
					error,
					" ",
					/* @__PURE__ */ jsx(Link, {
						to: `/producto/${product.url_handle}`,
						className: "underline",
						children: "Ver producto"
					})
				]
			})
		]
	});
}
// src/components/home/featured.tsx
function Featured({ products, unavailable, title = "Un buen comienzo." }) {
	return /* @__PURE__ */ jsxs("section", {
		id: "seleccion",
		className: "site-width py-16 md:py-20",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "mb-8 flex items-end justify-between gap-5",
			children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("p", {
				className: "eyebrow mb-3 text-muted-foreground",
				children: "BIEN ELEGIDOS, PARA TI"
			}), /* @__PURE__ */ jsx("h2", {
				className: "section-title",
				children: title
			})] }), /* @__PURE__ */ jsxs(Link, {
				className: "flex items-center gap-2 text-xs",
				to: "/tienda",
				children: ["Ver todo ", /* @__PURE__ */ jsx(ArrowUpRight, { size: 17 })]
			})]
		}), unavailable ? /* @__PURE__ */ jsxs("div", {
			className: "border-y border-border py-10 text-sm text-muted-foreground",
			children: ["El catálogo no está disponible en este momento. ", /* @__PURE__ */ jsx(Link, {
				to: "/tienda",
				className: "underline",
				children: "Volver a intentar"
			})]
		}) : products.length ? /* @__PURE__ */ jsx("div", {
			className: "grid grid-cols-2 gap-x-5 gap-y-9 lg:grid-cols-4",
			children: products.slice(0, 4).map((product) => /* @__PURE__ */ jsx(ProductCard, { product }, product.id))
		}) : /* @__PURE__ */ jsx("p", {
			className: "py-10 text-muted-foreground",
			children: "Estamos preparando nuestra primera selección. Vuelve pronto."
		})]
	});
}
// src/components/home/coming-soon.tsx
function ComingSoon() {
	return /* @__PURE__ */ jsxs("section", {
		id: "proximamente",
		className: "site-width mb-16 grid gap-0 overflow-hidden rounded-lg bg-secondary md:grid-cols-[.8fr_1.2fr]",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "relative flex min-h-[260px] items-center justify-center overflow-hidden border-b border-foreground/15 md:border-b-0 md:border-r",
			children: [/* @__PURE__ */ jsx("span", {
				"aria-hidden": "true",
				className: "absolute text-[230px] font-extralight leading-none text-primary/25",
				children: "↗"
			}), /* @__PURE__ */ jsxs("div", {
				className: "relative rotate-[-8deg] border border-primary/30 bg-background px-8 py-5 shadow-sm",
				children: [/* @__PURE__ */ jsx("p", {
					className: "eyebrow mb-2 text-primary",
					children: "EN CAMINO"
				}), /* @__PURE__ */ jsxs("p", {
					className: "text-[32px] font-extrabold leading-[.95] tracking-tight",
					children: [
						"Más estilo.",
						/* @__PURE__ */ jsx("br", {}),
						"Más impulso."
					]
				})]
			})]
		}), /* @__PURE__ */ jsxs("div", {
			className: "px-8 py-12 md:px-14",
			children: [
				/* @__PURE__ */ jsx("p", {
					className: "eyebrow mb-5",
					children: "LO MEJOR TAMBIÉN ESTÁ POR VENIR"
				}),
				/* @__PURE__ */ jsxs("h2", {
					className: "section-title max-w-md",
					children: [
						"Una tienda que",
						/* @__PURE__ */ jsx("br", {}),
						"crece contigo."
					]
				}),
				/* @__PURE__ */ jsx("p", {
					className: "mb-7 mt-5 max-w-md text-sm leading-7 text-secondary-foreground",
					children: "Empezamos con lo esencial. Pronto sumaremos más ropa, tenis y nuevos hallazgos de tecnología. Nuestra selección no se queda quieta. Tú tampoco."
				}),
				/* @__PURE__ */ jsxs(Link, {
					to: "/tienda",
					className: "inline-flex items-center gap-5 border-b border-primary pb-2 text-xs",
					children: ["Descubre lo que ya llegó ", /* @__PURE__ */ jsx(ArrowUpRight, { size: 17 })]
				})
			]
		})]
	});
}
// src/data/shopping-questions.ts
var SHOPPING_QUESTIONS = [
	{
		q: "¿Cómo podré pagar?",
		a: PAYMENT_NOTICE + " Cuando estén activas, verás los métodos disponibles al finalizar la compra."
	},
	{
		q: "¿La ropa ya está disponible?",
		a: "Estamos preparando una colección más amplia. Los artículos y precios actuales son ejemplos; confirmaremos la disponibilidad real antes de abrir los pagos."
	},
	{
		q: "¿Cómo funcionan los envíos?",
		a: "Las zonas de entrega, los costos y los plazos se definirán antes de abrir las ventas. Revisa esta información y el resumen de compra antes de pagar."
	},
	{
		q: "¿Qué debo saber sobre las proteínas?",
		a: "Consulta los ingredientes, alérgenos, porciones y recomendaciones del fabricante. Los suplementos no sustituyen una alimentación equilibrada; si tienes dudas, consulta a un profesional de salud."
	}
];
// src/components/home/shopping-guide.tsx
function ShoppingGuide() {
	return /* @__PURE__ */ jsx("section", {
		id: "preguntas",
		className: "site-width pb-20",
		children: /* @__PURE__ */ jsxs("div", {
			className: "grid gap-10 border-t border-border pt-12 md:grid-cols-[.8fr_1.2fr]",
			children: [/* @__PURE__ */ jsxs("div", { children: [
				/* @__PURE__ */ jsx("p", {
					className: "eyebrow mb-4 text-muted-foreground",
					children: "COMPRA A TU RITMO"
				}),
				/* @__PURE__ */ jsxs("h2", {
					className: "section-title",
					children: [
						"Claro desde",
						/* @__PURE__ */ jsx("br", {}),
						"el primer clic."
					]
				}),
				/* @__PURE__ */ jsx("p", {
					className: "mt-5 max-w-xs text-sm leading-6 text-muted-foreground",
					children: "Lo que necesitas saber antes de elegir tu siguiente favorito."
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "mt-7 flex gap-5 text-primary",
					children: [
						/* @__PURE__ */ jsx(CreditCard, {
							size: 23,
							strokeWidth: 1.4
						}),
						/* @__PURE__ */ jsx(Banknote, {
							size: 23,
							strokeWidth: 1.4
						}),
						/* @__PURE__ */ jsx(ArrowLeftRight, {
							size: 23,
							strokeWidth: 1.4
						})
					]
				})
			] }), /* @__PURE__ */ jsx("div", { children: SHOPPING_QUESTIONS.map(({ q, a }) => /* @__PURE__ */ jsxs("details", {
				className: "group border-b border-border py-5",
				children: [/* @__PURE__ */ jsxs("summary", {
					className: "flex cursor-pointer list-none items-center justify-between gap-5 text-sm font-medium",
					children: [q, /* @__PURE__ */ jsx(ArrowUpRight, {
						size: 17,
						className: "shrink-0 transition-transform group-open:rotate-90"
					})]
				}), /* @__PURE__ */ jsx("p", {
					className: "max-w-xl pt-4 text-sm leading-7 text-muted-foreground",
					children: a
				})]
			}, q)) })]
		})
	});
}
// src/routes/home.tsx
var home_exports = /* @__PURE__ */ __exportAll({
	default: () => home_default,
	loader: () => loader$4,
	meta: () => meta$6
});
function meta$6({ matches, location }) {
	return seo({
		matches,
		location
	}, {
		title: "Impulso Market — Tu rutina, tu estilo, tus favoritos",
		description: "Descubre proteínas, ropa, tecnología, accesorios y tenis en Impulso Market. Una selección para entrenar, salir y dar impulso a tu día a día.",
		image: HERO_IMAGE,
		jsonLd: [{
			"@context": "https://schema.org",
			"@type": "WebSite",
			name: "Impulso Market",
			inLanguage: "es-MX"
		}, {
			"@context": "https://schema.org",
			"@type": "Organization",
			name: "Impulso Market",
			description: "Tienda de proteínas, ropa, tecnología, accesorios y tenis."
		}]
	});
}
async function loader$4() {
	try {
		const { products } = await getProducts({
			limit: 8,
			sort_by: "order",
			order: "ASC",
			exclude_types: "subscription"
		});
		return {
			products,
			unavailable: false
		};
	} catch (error) {
		if (error instanceof EcommerceApiError && error.status === 404) throw new Response("No encontrado", { status: 404 });
		return {
			products: [],
			unavailable: true
		};
	}
}
var home_default = UNSAFE_withComponentProps(function HomePage({ loaderData }) {
	return /* @__PURE__ */ jsxs("main", { children: [
		/* @__PURE__ */ jsx(Hero, {}),
		/* @__PURE__ */ jsx(CategoryRail, {}),
		/* @__PURE__ */ jsx(Featured, {
			products: loaderData.products,
			unavailable: loaderData.unavailable
		}),
		/* @__PURE__ */ jsx(ComingSoon, {}),
		/* @__PURE__ */ jsx(ShoppingGuide, {})
	] });
});
// src/hooks/use-list-filter.ts
var normalize = (value) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase().trim();
var toList = (value) => typeof value === "string" ? [value] : value;
/**
* Search box + category filter over a list already on the page (menu, portfolio,
* products, articles, team), with optional paging. Matching ignores case and
* accents, so "cafe" finds "Café". It holds no markup: render the chips, the
* input, `results` and the page controls however the site looks.
*
*   const filter = useListFilter({ items: dishes, searchText: d => d.name, categoryOf: d => d.course, pageSize: 12 });
*   <input value={filter.query} onChange={e => filter.setQuery(e.target.value)} />
*   {filter.categories.map(c => <button aria-pressed={filter.category === c} onClick={() => filter.setCategory(c)}>…)}
*   {filter.results.map(…)}
*   <button disabled={filter.page === 1} onClick={() => filter.setPage(filter.page - 1)}>…</button>
*
* `setCategory(null)` shows every category. `categories` keeps the order items
* first use them. Changing the query or category goes back to page 1, and
* `matches` is the full filtered list when the page is not what you need.
*/
function useListFilter({ items, searchText, categoryOf, pageSize }) {
	const [query, setQuery] = useState("");
	const [category, setCategory] = useState(null);
	const [page, setPage] = useState(1);
	const categories = useMemo(() => {
		if (!categoryOf) return [];
		return [...new Set(items.flatMap((item) => toList(categoryOf(item))))];
	}, [items, categoryOf]);
	const needle = normalize(query);
	const matches = useMemo(() => items.filter((item) => {
		if (category && categoryOf && !toList(categoryOf(item)).includes(category)) return false;
		if (needle && searchText && !normalize(searchText(item)).includes(needle)) return false;
		return true;
	}), [
		items,
		category,
		categoryOf,
		needle,
		searchText
	]);
	const pageCount = pageSize ? Math.max(1, Math.ceil(matches.length / pageSize)) : 1;
	const currentPage = Math.min(page, pageCount);
	const results = pageSize ? matches.slice((currentPage - 1) * pageSize, currentPage * pageSize) : matches;
	useEffect(() => {
		setPage(1);
	}, [needle, category]);
	const reset = useCallback(() => {
		setQuery("");
		setCategory(null);
		setPage(1);
	}, []);
	return {
		query,
		setQuery,
		category,
		setCategory,
		categories,
		matches,
		results,
		isFiltered: Boolean(needle || category),
		page: currentPage,
		pageCount,
		setPage,
		reset
	};
}
// src/lib/catalog-sort.ts
var CATALOG_SORTS = [
	{
		value: "seleccion",
		label: "Nuestra selección"
	},
	{
		value: "menor",
		label: "Precio: menor a mayor"
	},
	{
		value: "mayor",
		label: "Precio: mayor a menor"
	},
	{
		value: "nombre",
		label: "Nombre: A a Z"
	}
];
function sortCatalog(products, sort) {
	const byName = (a, b) => a.title.localeCompare(b.title, "es", { sensitivity: "base" }) || a.id.localeCompare(b.id);
	return [...products].sort((a, b) => {
		if (sort === "menor") return a.price_in_cents - b.price_in_cents || byName(a, b);
		if (sort === "mayor") return b.price_in_cents - a.price_in_cents || byName(a, b);
		if (sort === "nombre") return byName(a, b);
		return a.order - b.order || byName(a, b);
	});
}
// src/components/shop/catalog.tsx
function Catalog({ products, unavailable }) {
	const [params, setParams] = useSearchParams();
	const category = params.get("categoria");
	const sort = CATALOG_SORTS.some((option) => option.value === params.get("orden")) ? params.get("orden") : "seleccion";
	const filter = useListFilter({
		items: sortCatalog(category ? products.filter((product) => productCategory(product) === category) : products, sort),
		searchText: (product) => product.title,
		pageSize: 12
	});
	function changeSort(value) {
		const next = new URLSearchParams(params);
		next.set("orden", value);
		filter.setPage(1);
		setParams(next, { preventScrollReset: true });
	}
	const categoryLink = (value) => {
		const next = new URLSearchParams();
		if (value) next.set("categoria", value);
		next.set("orden", sort);
		return `/tienda?${next}`;
	};
	return /* @__PURE__ */ jsxs("section", {
		className: "site-width pb-20 pt-12",
		children: [
			/* @__PURE__ */ jsxs(Link, {
				to: "/",
				className: "mb-8 inline-flex items-center gap-2 text-xs text-muted-foreground",
				children: [/* @__PURE__ */ jsx(ArrowLeft, { size: 13 }), " Inicio"]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "mb-9 flex flex-col justify-between gap-6 md:flex-row md:items-end",
				children: [/* @__PURE__ */ jsxs("div", { children: [
					/* @__PURE__ */ jsx("p", {
						className: "eyebrow mb-3 text-primary",
						children: "LA SELECCIÓN IMPULSO"
					}),
					/* @__PURE__ */ jsx("h1", {
						className: "section-title",
						children: category || "Encuentra tu favorito."
					}),
					/* @__PURE__ */ jsx("p", {
						className: "mt-4 text-sm text-muted-foreground",
						children: "Para tu rutina, tu estilo y todo lo que viene."
					})
				] }), /* @__PURE__ */ jsxs("p", {
					className: "text-xs text-muted-foreground",
					children: [filter.matches.length, " productos · Precios en MXN"]
				})]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "mb-8 flex flex-wrap gap-2 border-b border-border pb-6",
				children: [null, ...CATEGORIES].map((value) => /* @__PURE__ */ jsx(Link, {
					to: categoryLink(value),
					"aria-current": category === value ? "page" : void 0,
					className: `rounded-md px-4 py-3 text-xs font-medium ${category === value ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-secondary"}`,
					children: value || "Ver todo"
				}, value || "todo"))
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "catalog-toolbar mb-5 flex flex-col justify-between gap-5 rounded-lg border border-border bg-card p-4 sm:flex-row",
				children: [/* @__PURE__ */ jsxs("label", {
					className: "relative block sm:w-80",
					children: [
						/* @__PURE__ */ jsx("span", {
							className: "sr-only",
							children: "Buscar en el catálogo"
						}),
						/* @__PURE__ */ jsx(Search, {
							size: 16,
							className: "absolute left-3 top-4 text-muted-foreground"
						}),
						/* @__PURE__ */ jsx("input", {
							type: "search",
							placeholder: "¿Qué estás buscando?",
							value: filter.query,
							onChange: (event) => filter.setQuery(event.target.value),
							className: "h-12 w-full rounded-md border border-border bg-background pl-10 pr-4 text-sm"
						})
					]
				}), /* @__PURE__ */ jsxs("label", {
					htmlFor: "catalog-sort",
					className: "flex flex-col gap-2 text-xs font-medium sm:flex-row sm:items-center",
					children: [/* @__PURE__ */ jsxs("span", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ jsx(SlidersHorizontal, { size: 16 }), "Ordenar por"]
					}), /* @__PURE__ */ jsxs("select", {
						id: "catalog-sort",
						value: sort,
						onChange: (event) => changeSort(event.target.value),
						className: "h-12 cursor-pointer rounded-md border border-border bg-background px-3 text-sm text-foreground",
						children: [
							/* @__PURE__ */ jsx("option", {
								value: "seleccion",
								children: "Nuestra selección"
							}),
							/* @__PURE__ */ jsx("option", {
								value: "menor",
								children: "Precio: menor a mayor"
							}),
							/* @__PURE__ */ jsx("option", {
								value: "mayor",
								children: "Precio: mayor a menor"
							}),
							/* @__PURE__ */ jsx("option", {
								value: "nombre",
								children: "Nombre: A a Z"
							})
						]
					})]
				})]
			}),
			/* @__PURE__ */ jsxs("p", {
				role: "status",
				"aria-live": "polite",
				className: "mb-8 text-xs text-muted-foreground",
				children: [
					filter.matches.length,
					" resultados · ",
					CATALOG_SORTS.find((option) => option.value === sort)?.label,
					filter.query && ` · Búsqueda: ${filter.query}`
				]
			}),
			unavailable ? /* @__PURE__ */ jsxs("div", {
				className: "py-20 text-center",
				children: [
					/* @__PURE__ */ jsx("h2", {
						className: "text-xl font-semibold",
						children: "No pudimos cargar el catálogo"
					}),
					/* @__PURE__ */ jsx("p", {
						className: "my-4 text-sm text-muted-foreground",
						children: "El servicio no está disponible en este momento."
					}),
					/* @__PURE__ */ jsx(Link, {
						to: "/tienda",
						reloadDocument: true,
						className: "outline-button",
						children: "Volver a intentar"
					})
				]
			}) : filter.results.length ? /* @__PURE__ */ jsx("div", {
				className: "grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4",
				children: filter.results.map((product) => /* @__PURE__ */ jsx(ProductCard, { product }, product.id))
			}) : /* @__PURE__ */ jsxs("div", {
				className: "py-20 text-center",
				children: [
					/* @__PURE__ */ jsx("h2", {
						className: "text-2xl font-semibold",
						children: "Lo nuevo está en camino."
					}),
					/* @__PURE__ */ jsx("p", {
						className: "mb-6 mt-3 text-sm text-muted-foreground",
						children: filter.query ? "No encontramos productos con esa búsqueda." : "Estamos preparando más productos para esta categoría."
					}),
					filter.query && /* @__PURE__ */ jsx("button", {
						className: "outline-button mr-3",
						onClick: filter.reset,
						children: "Limpiar búsqueda"
					}),
					/* @__PURE__ */ jsx(Link, {
						to: "/tienda",
						className: "primary-button",
						children: "Explorar todo"
					})
				]
			}),
			filter.pageCount > 1 && /* @__PURE__ */ jsxs("div", {
				className: "mt-10 flex items-center justify-center gap-5 text-xs",
				children: [
					/* @__PURE__ */ jsxs("button", {
						className: "outline-button",
						disabled: filter.page === 1,
						onClick: () => filter.setPage(filter.page - 1),
						children: [/* @__PURE__ */ jsx(ArrowLeft, { size: 14 }), "Anterior"]
					}),
					/* @__PURE__ */ jsxs("span", { children: [
						filter.page,
						" de ",
						filter.pageCount
					] }),
					/* @__PURE__ */ jsxs("button", {
						className: "outline-button",
						disabled: filter.page === filter.pageCount,
						onClick: () => filter.setPage(filter.page + 1),
						children: ["Siguiente", /* @__PURE__ */ jsx(ArrowRight, { size: 14 })]
					})
				]
			})
		]
	});
}
// src/routes/shop.tsx
var shop_exports = /* @__PURE__ */ __exportAll({
	default: () => shop_default,
	loader: () => loader$3,
	meta: () => meta$5
});
function meta$5({ matches, location }) {
	return seo({
		matches,
		location
	}, {
		title: "Explora proteínas, estilo y tecnología — Impulso Market",
		description: "Explora el catálogo de Impulso Market: proteínas, ropa, cargadores, lentes y tenis. Busca tus favoritos y descubre nuevos productos para tu rutina.",
		image: HERO_IMAGE,
		jsonLd: {
			"@context": "https://schema.org",
			"@type": "CollectionPage",
			name: "Tienda Impulso Market"
		}
	});
}
async function loader$3() {
	try {
		const { products } = await getProducts({
			limit: 2e3,
			sort_by: "order",
			order: "ASC",
			exclude_types: "subscription"
		});
		return {
			products,
			unavailable: false
		};
	} catch (error) {
		if (error instanceof EcommerceApiError && error.status === 404) throw new Response("No encontrado", { status: 404 });
		return {
			products: [],
			unavailable: true
		};
	}
}
var shop_default = UNSAFE_withComponentProps(function Shop({ loaderData }) {
	return /* @__PURE__ */ jsx("main", { children: /* @__PURE__ */ jsx(Catalog, {
		products: loaderData.products,
		unavailable: loaderData.unavailable
	}) });
});
// src/hooks/use-product-options.ts
/**
* Whether a variant can be bought now. Untracked variants (donations, services,
* anything with `manage_inventory` false) report a stock of 0 but are always
* available, so stock is only read when the store tracks it.
*/
var isVariantInStock = (variant) => !variant.manage_inventory || (variant.inventory_quantity ?? 0) > 0;
var selectionOf = (variant) => Object.fromEntries((variant?.options ?? []).map((option) => [option.option_id, option.value]));
/** The first in-stock variant, so the page opens on something that can be bought. */
var initialSelection = (product) => selectionOf(product.variants.find(isVariantInStock) ?? product.variants[0]);
var matches = (variant, selection) => Object.entries(selection).every(([optionId, value]) => variant.options.some((option) => option.option_id === optionId && option.value === value));
/**
* Option picker state for a product page: which value of each option (Size,
* Colour, …) is chosen, which variant that resolves to, and which values would
* lead to a sold-out or missing combination. It holds no markup: render the
* swatches, chips or selects the site's design calls for.
*
*   const picker = useProductOptions(product);
*   {product.options.map(option => option.values.map(({ value }) => (
*     <button aria-pressed={picker.selection[option.id] === value}
*       disabled={!picker.isValueAvailable(option.id, value)}
*       onClick={() => picker.select(option.id, value)}>{value}</button>)))}
*   <button disabled={!picker.canAddToCart} onClick={() => addLine(cartLineFromVariant({ product, variant: picker.variant!, quantity }))}>…</button>
*
* It starts on the first in-stock variant, and starts over when the page moves
* to another product. `maxQuantity` is null when stock is not tracked; cap a
* quantity input with it otherwise. Not for a custom-amount donation, which
* needs the amount input from the ecommerce skill instead.
*/
function useProductOptions(product) {
	const [picked, setPicked] = useState(null);
	const selection = picked?.productId === product.id ? picked.selection : initialSelection(product);
	const variant = useMemo(() => {
		if (!product.options.length) return product.variants[0] ?? null;
		return product.options.every((option) => selection[option.id]) ? product.variants.find((candidate) => matches(candidate, selection)) ?? null : null;
	}, [product, selection]);
	const select = useCallback((optionId, value) => {
		setPicked((current) => ({
			productId: product.id,
			selection: {
				...current?.productId === product.id ? current.selection : initialSelection(product),
				[optionId]: value
			}
		}));
	}, [product]);
	const isValueAvailable = useCallback((optionId, value) => {
		const candidateSelection = {
			...selection,
			[optionId]: value
		};
		return product.variants.some((candidate) => matches(candidate, candidateSelection) && isVariantInStock(candidate));
	}, [product, selection]);
	const isInStock = variant ? isVariantInStock(variant) : false;
	return {
		selection,
		select,
		variant,
		isValueAvailable,
		isInStock,
		canAddToCart: Boolean(variant) && isInStock && !variant?.donation,
		maxQuantity: variant?.manage_inventory ? Math.max(0, variant.inventory_quantity ?? 0) : null
	};
}
// src/components/product/product-details.tsx
function ProductDetails({ product }) {
	const picker = useProductOptions(product);
	const cart = useCart();
	const [quantity, setQuantity] = useState(1);
	const [imageIndex, setImageIndex] = useState(0);
	const [added, setAdded] = useState(false);
	const [error, setError] = useState("");
	const [busy, setBusy] = useState(false);
	const images = [...product.images].sort((a, b) => a.order - b.order);
	const variant = picker.variant;
	const custom = product.variants.find((v) => v.donation?.allow_custom_amount);
	const presets = product.variants.filter((v) => !v.donation);
	const [presetId, setPresetId] = useState(presets[0]?.id || "");
	const [customAmount, setCustomAmount] = useState("");
	const [useCustom, setUseCustom] = useState(!presets.length);
	const isDonation = product.type.value === "donation";
	const chosenVariant = isDonation ? useCustom ? custom : presets.find((v) => v.id === presetId) : variant;
	const factor = 10 ** (custom?.currency_info?.decimal_digits ?? 2);
	const existingQuantity = cart.lines.find((l) => l.variantId === variant?.id)?.quantity ?? 0;
	const available = picker.maxQuantity === null ? null : Math.max(0, picker.maxQuantity - existingQuantity);
	useEffect(() => {
		if (!variant) return;
		try {
			EcommerceTrackingEvent.ViewItem;
		} catch {}
	}, [product, variant]);
	const add = async () => {
		if (!chosenVariant || busy || cart.isLoading || !product.purchasable) return;
		setError("");
		let amount;
		if (isDonation && useCustom && custom?.donation) {
			amount = Math.round(Number(customAmount) * factor);
			if (!Number.isFinite(amount) || !customAmount || amount < custom.donation.min_amount || custom.donation.max_amount != null && amount > custom.donation.max_amount) {
				setError("Introduce un importe dentro del rango indicado.");
				return;
			}
		}
		if (!isDonation && available !== null && quantity > available) {
			setError("La cantidad supera las existencias disponibles, incluyendo tu carrito.");
			return;
		}
		setBusy(true);
		setAdded(false);
		try {
			if (chosenVariant.manage_inventory === true) {
				const currentStock = (await getProductQuantities({
					fields: "inventory_quantity",
					product_ids: [product.id]
				})).variants.find((item) => item.id === chosenVariant.id)?.inventory_quantity ?? chosenVariant.inventory_quantity ?? 0;
				if ((cart.lines.find((line) => line.variantId === chosenVariant.id)?.quantity ?? 0) + (isDonation ? 1 : quantity) > currentStock) {
					setError("No hay suficientes existencias para esa cantidad. Revisa lo que ya tienes en tu carrito.");
					return;
				}
			}
			cart.addLine(cartLineFromVariant({
				product,
				variant: chosenVariant,
				quantity: isDonation ? 1 : quantity,
				donationAmountInCents: amount
			}));
			setAdded(true);
		} catch {
			setError("No pudimos comprobar las existencias. Inténtalo de nuevo.");
		} finally {
			setBusy(false);
		}
	};
	return /* @__PURE__ */ jsxs("section", {
		className: "site-width pb-20 pt-10",
		children: [/* @__PURE__ */ jsxs(Link, {
			to: "/tienda",
			className: "mb-8 inline-flex items-center gap-2 text-xs text-muted-foreground",
			children: [/* @__PURE__ */ jsx(ArrowLeft, { size: 14 }), " Volver a la tienda"]
		}), /* @__PURE__ */ jsxs("div", {
			className: "grid gap-10 md:grid-cols-2 lg:gap-20",
			children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
				className: "bracket-frame aspect-square overflow-hidden rounded-lg bg-muted",
				children: images[imageIndex]?.url || product.image ? /* @__PURE__ */ jsx("img", {
					src: images[imageIndex]?.url || product.image,
					alt: product.title,
					className: "h-full w-full object-cover mix-blend-multiply"
				}) : /* @__PURE__ */ jsx("div", {
					className: "flex h-full items-center justify-center text-muted-foreground",
					children: /* @__PURE__ */ jsx(Package, { size: 64 })
				})
			}), images.length > 1 && /* @__PURE__ */ jsx("div", {
				className: "mt-3 flex gap-3 overflow-x-auto",
				children: images.map((image, i) => /* @__PURE__ */ jsx("button", {
					onClick: () => setImageIndex(i),
					"aria-label": `Ver imagen ${i + 1}`,
					"aria-pressed": imageIndex === i,
					className: `h-20 w-20 shrink-0 overflow-hidden rounded-sm border ${imageIndex === i ? "border-primary" : "border-transparent"}`,
					children: /* @__PURE__ */ jsx("img", {
						src: image.url,
						alt: "",
						className: "h-full w-full object-cover"
					})
				}, image.url))
			})] }), /* @__PURE__ */ jsxs("div", {
				className: "py-3",
				children: [
					/* @__PURE__ */ jsxs("p", {
						className: "eyebrow mb-5 text-muted-foreground",
						children: [productCategory(product), " · IMPULSO MARKET"]
					}),
					/* @__PURE__ */ jsx("h1", {
						className: "section-title mb-5",
						children: product.title
					}),
					!(isDonation && useCustom) && /* @__PURE__ */ jsxs("p", {
						className: "mb-6 text-2xl font-medium text-primary",
						children: [
							chosenVariant?.sale_price_formatted || chosenVariant?.price_formatted || product.price_formatted,
							" ",
							/* @__PURE__ */ jsx("span", {
								className: "text-xs text-muted-foreground",
								children: "MXN"
							})
						]
					}),
					/* @__PURE__ */ jsx("div", {
						className: "prose-store text-sm",
						dangerouslySetInnerHTML: { __html: product.description }
					}),
					product.options.map((option) => /* @__PURE__ */ jsxs("fieldset", {
						className: "mt-6",
						children: [/* @__PURE__ */ jsx("legend", {
							className: "mb-3 text-xs font-semibold",
							children: option.title
						}), /* @__PURE__ */ jsx("div", {
							className: "flex flex-wrap gap-2",
							children: [...new Set(option.values.map((v) => v.value))].map((value) => /* @__PURE__ */ jsx("button", {
								"aria-pressed": picker.selection[option.id] === value,
								disabled: !picker.isValueAvailable(option.id, value),
								onClick: () => {
									picker.select(option.id, value);
									setAdded(false);
									setQuantity(1);
								},
								className: `outline-button ${picker.selection[option.id] === value ? "!border-primary bg-secondary" : ""}`,
								children: value
							}, value))
						})]
					}, option.id)),
					isDonation && /* @__PURE__ */ jsxs("div", {
						className: "mt-6",
						children: [
							/* @__PURE__ */ jsx("p", {
								className: "mb-3 text-xs font-semibold",
								children: "Elige el importe"
							}),
							/* @__PURE__ */ jsx("div", {
								className: "flex flex-wrap gap-2",
								children: presets.map((v) => /* @__PURE__ */ jsx("button", {
									className: `outline-button ${!useCustom && presetId === v.id ? "!border-primary" : ""}`,
									"aria-pressed": !useCustom && presetId === v.id,
									onClick: () => {
										setUseCustom(false);
										setPresetId(v.id);
										setAdded(false);
									},
									children: v.price_formatted
								}, v.id))
							}),
							custom?.donation && /* @__PURE__ */ jsxs("label", {
								className: "mt-5 block text-xs font-medium",
								children: [
									"O introduce tu propio importe",
									/* @__PURE__ */ jsx("input", {
										type: "number",
										inputMode: "decimal",
										value: customAmount,
										min: custom.donation.min_amount / factor,
										max: custom.donation.max_amount == null ? void 0 : custom.donation.max_amount / factor,
										step: 1 / factor,
										onFocus: () => setUseCustom(true),
										onChange: (e) => {
											setCustomAmount(e.target.value);
											setUseCustom(true);
											setAdded(false);
										},
										className: "mt-2 block h-12 w-full rounded-sm border bg-background px-3"
									}),
									/* @__PURE__ */ jsxs("span", {
										className: "mt-2 block font-normal text-muted-foreground",
										children: [
											"Mínimo ",
											formatCurrency(custom.donation.min_amount, custom.currency_info),
											custom.donation.max_amount != null ? ` · Máximo ${formatCurrency(custom.donation.max_amount, custom.currency_info)}` : ""
										]
									})
								]
							})
						]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "mt-8 flex flex-wrap gap-3",
						children: [!isDonation && /* @__PURE__ */ jsxs("div", {
							className: "flex h-12 items-center rounded-sm border border-border",
							children: [
								/* @__PURE__ */ jsx("button", {
									className: "flex h-11 w-11 items-center justify-center",
									"aria-label": "Reducir cantidad",
									disabled: quantity <= 1,
									onClick: () => setQuantity((q) => q - 1),
									children: /* @__PURE__ */ jsx(Minus, { size: 14 })
								}),
								/* @__PURE__ */ jsx("span", {
									className: "w-8 text-center text-sm",
									children: quantity
								}),
								/* @__PURE__ */ jsx("button", {
									className: "flex h-11 w-11 items-center justify-center",
									"aria-label": "Aumentar cantidad",
									disabled: available !== null && quantity >= available,
									onClick: () => setQuantity((q) => q + 1),
									children: /* @__PURE__ */ jsx(Plus, { size: 14 })
								})
							]
						}), /* @__PURE__ */ jsxs("button", {
							onClick: add,
							disabled: cart.isLoading || busy || !product.purchasable || !chosenVariant || !isDonation && !picker.canAddToCart || !isDonation && available === 0,
							className: "primary-button flex-1",
							children: [busy ? "Agregando…" : added ? "Agregar otro" : !product.purchasable ? "No disponible" : !chosenVariant ? "Elige tus opciones" : !isDonation && available === 0 ? "Sin más existencias" : "Agregar al carrito", added ? /* @__PURE__ */ jsx(Check, { size: 17 }) : /* @__PURE__ */ jsx(Plus, { size: 17 })]
						})]
					}),
					error && /* @__PURE__ */ jsx("p", {
						role: "alert",
						className: "mt-3 text-sm text-destructive",
						children: error
					}),
					added && /* @__PURE__ */ jsxs("p", {
						role: "status",
						className: "mt-4 flex items-center gap-2 text-sm text-primary",
						children: [
							/* @__PURE__ */ jsx(Check, { size: 16 }),
							" Agregado. ",
							/* @__PURE__ */ jsx(Link, {
								to: "/carrito",
								className: "underline",
								children: "Ver mi carrito"
							}),
							/* @__PURE__ */ jsx(ArrowUpRight, { size: 14 })
						]
					}),
					!added && !error && (!product.purchasable || !isDonation && available === 0) && /* @__PURE__ */ jsx("p", {
						role: "status",
						className: "mt-4 text-sm text-muted-foreground",
						children: existingQuantity > 0 ? "Ya tienes las unidades disponibles en tu carrito." : "Este producto no tiene existencias disponibles por el momento."
					}),
					/* @__PURE__ */ jsx("p", {
						className: "mt-5 text-[11px] text-muted-foreground",
						children: "Puedes guardar tus favoritos en el carrito aunque los pagos todavía no estén habilitados."
					}),
					/* @__PURE__ */ jsx("div", {
						className: "mt-7 border-t border-border pt-5 text-xs leading-6 text-muted-foreground",
						children: PAYMENT_NOTICE
					}),
					[...product.additional_info].sort((a, b) => a.order - b.order).map((info) => /* @__PURE__ */ jsxs("details", {
						className: "border-b border-border py-5",
						children: [/* @__PURE__ */ jsx("summary", {
							className: "cursor-pointer text-sm font-medium",
							children: info.title
						}), /* @__PURE__ */ jsx("div", {
							className: "prose-store mt-3 text-sm",
							dangerouslySetInnerHTML: { __html: info.description }
						})]
					}, info.id))
				]
			})]
		})]
	});
}
// src/hooks/use-product-reviews.ts
/**
* The store's review-request email links to `/product/{handle}` with these params, one link per
* star, so a shopper lands on the product page with the review form already open.
*/
var REVIEW_MODAL_PARAM = "open-modal";
var REVIEW_MODAL_NAME = "EcommerceSubmitReviewModal";
var REVIEW_TOKEN_PARAM = "reviewToken";
var REVIEW_LINK_PARAMS = [
	REVIEW_MODAL_PARAM,
	"rating",
	"reviewerName",
	"reviewerEmail",
	REVIEW_TOKEN_PARAM
];
var EMPTY_PREFILL = {
	rating: 0,
	reviewerName: "",
	email: ""
};
var toRating = (value) => {
	const rating = Number.parseInt(value ?? "", 10);
	return rating >= 1 && rating <= 5 ? rating : 0;
};
var summarizeReviews = (reviews) => ({
	total: reviews.length,
	average: reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0
});
var addRating = (summary, rating) => ({
	total: summary.total + 1,
	average: (summary.average * summary.total + rating) / (summary.total + 1)
});
/**
* Reviews for one product page: the published list, a rating summary, a submit call and the
* review form's open state. Everything loads in the browser after mount, so the page keeps its
* normal `loader`. It holds no markup: stars, list, form and dialog are the site's to design.
*
*   const reviews = useProductReviews({ productId: product.id, reviewsAnalytics: product.reviews_analytics });
*   {reviews.isEnabled && <section>{reviews.summary && …}{reviews.reviews.map(review => <li key={review.id}>…</li>)}</section>}
*   <Dialog open={reviews.isFormOpen} onOpenChange={reviews.setIsFormOpen}>
*     <form> seeded from reviews.prefill, sent with reviews.submit({ email, rating, reviewerName, comment }) </form>
*   </Dialog>
*
* `isEnabled` is true only once this product's reviews have loaded; show no reviews section
* while it is false, which also covers a failed request. Render the dialog regardless: when the
* URL carries the review email's params the form opens with `prefill` filled in and the params
* are removed from the address bar, so it has to open even if the list failed to load. The hook
* closes it once the store says reviews are off.
*
* `summary` comes from `reviewsAnalytics`, or from the list when it holds every review, and is
* null otherwise; show its total and average together so they never disagree. `submit` resolves
* to `'published'` (already in the list and the summary), `'pending'` (awaits the merchant's
* approval) or `'already_reviewed'`; anything else throws. A review sent from the email link
* carries its `reviewToken`, which marks it as from a buyer.
*/
function useProductReviews({ productId, reviewsAnalytics }) {
	const [searchParams] = useSearchParams();
	const [reviews, setReviews] = useState([]);
	const [summary, setSummary] = useState(null);
	const [isEnabled, setIsEnabled] = useState(false);
	const [isLoading, setIsLoading] = useState(true);
	const [isFormOpen, setIsFormOpen] = useState(false);
	const [prefill, setPrefill] = useState(EMPTY_PREFILL);
	const [verificationToken, setVerificationToken] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);
	const analyticsTotal = reviewsAnalytics?.total_reviews ?? 0;
	const analyticsAverage = reviewsAnalytics?.average_rating ?? 0;
	useEffect(() => {
		let isCurrent = true;
		setIsLoading(true);
		setIsEnabled(false);
		setReviews([]);
		setSummary(null);
		getProductReviews({ productId }).then((result) => {
			if (!isCurrent) return;
			if (!result) {
				setIsFormOpen(false);
				return;
			}
			setIsEnabled(true);
			setReviews(result.reviews);
			if (analyticsTotal > 0) setSummary({
				total: analyticsTotal,
				average: analyticsAverage
			});
			else if (result.count === result.reviews.length) setSummary(summarizeReviews(result.reviews));
		}).catch(() => {}).finally(() => {
			if (isCurrent) setIsLoading(false);
		});
		return () => {
			isCurrent = false;
		};
	}, [
		productId,
		analyticsTotal,
		analyticsAverage
	]);
	useEffect(() => {
		if (searchParams.get(REVIEW_MODAL_PARAM) !== REVIEW_MODAL_NAME) return;
		setPrefill({
			rating: toRating(searchParams.get("rating")),
			reviewerName: searchParams.get("reviewerName") ?? "",
			email: searchParams.get("reviewerEmail") ?? ""
		});
		setVerificationToken(searchParams.get(REVIEW_TOKEN_PARAM) ?? "");
		setIsFormOpen(true);
		const url = new URL(window.location.href);
		REVIEW_LINK_PARAMS.forEach((param) => url.searchParams.delete(param));
		window.history.replaceState(window.history.state, "", url);
	}, [searchParams]);
	return {
		reviews,
		summary,
		isEnabled,
		isLoading,
		isFormOpen,
		setIsFormOpen,
		prefill,
		isSubmitting,
		submit: useCallback(async (review) => {
			setIsSubmitting(true);
			try {
				const created = await createProductReview({
					...review,
					productId,
					verificationToken: verificationToken || void 0
				});
				if (created.status === "published") {
					setReviews((current) => [created, ...current]);
					setSummary((current) => current ? addRating(current, created.rating) : current);
				}
				setPrefill(EMPTY_PREFILL);
				setVerificationToken("");
				setIsFormOpen(false);
				return created.status === "published" ? "published" : "pending";
			} catch (error) {
				if (error instanceof EcommerceApiError && error.status === 409) return "already_reviewed";
				throw error;
			} finally {
				setIsSubmitting(false);
			}
		}, [productId, verificationToken])
	};
}
// src/lib/utils.ts
function cn(...inputs) {
	return twMerge(clsx(inputs));
}
// src/components/ui/dialog.tsx
var Dialog = DialogPrimitive.Root;
var DialogPortal = DialogPrimitive.Portal;
var DialogOverlay = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(DialogPrimitive.Overlay, {
	ref,
	className: cn("fixed inset-0 z-50 bg-black/80  data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0", className),
	...props
}));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;
var DialogContent = React.forwardRef(({ className, children, ...props }, ref) => /* @__PURE__ */ jsxs(DialogPortal, { children: [/* @__PURE__ */ jsx(DialogOverlay, {}), /* @__PURE__ */ jsxs(DialogPrimitive.Content, {
	ref,
	className: cn("fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg", className),
	...props,
	children: [children, /* @__PURE__ */ jsxs(DialogPrimitive.Close, {
		className: "absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground",
		children: [/* @__PURE__ */ jsx(X, { className: "h-4 w-4" }), /* @__PURE__ */ jsx("span", {
			className: "sr-only",
			children: "Close"
		})]
	})]
})] }));
DialogContent.displayName = DialogPrimitive.Content.displayName;
var DialogHeader = ({ className, ...props }) => /* @__PURE__ */ jsx("div", {
	className: cn("flex flex-col space-y-1.5 text-center sm:text-left", className),
	...props
});
DialogHeader.displayName = "DialogHeader";
var DialogFooter = ({ className, ...props }) => /* @__PURE__ */ jsx("div", {
	className: cn("flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2", className),
	...props
});
DialogFooter.displayName = "DialogFooter";
var DialogTitle = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(DialogPrimitive.Title, {
	ref,
	className: cn("text-lg font-semibold leading-none tracking-tight", className),
	...props
}));
DialogTitle.displayName = DialogPrimitive.Title.displayName;
var DialogDescription = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(DialogPrimitive.Description, {
	ref,
	className: cn("text-sm text-muted-foreground", className),
	...props
}));
DialogDescription.displayName = DialogPrimitive.Description.displayName;
// src/components/product/product-reviews.tsx
function ProductReviews({ product }) {
	const reviews = useProductReviews({
		productId: product.id,
		reviewsAnalytics: product.reviews_analytics
	});
	const [message, setMessage] = useState("");
	return /* @__PURE__ */ jsxs("section", {
		className: "site-width mb-16",
		children: [
			reviews.isEnabled && /* @__PURE__ */ jsxs("div", {
				className: "border-t border-border pt-10",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "flex flex-wrap items-center justify-between gap-4",
					children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h2", {
						className: "text-2xl font-semibold tracking-tight",
						children: "Opiniones de este producto"
					}), reviews.summary && /* @__PURE__ */ jsx("p", {
						className: "mt-2 text-sm text-muted-foreground",
						children: reviews.summary.total ? `${reviews.summary.average.toFixed(1)} de 5 · ${reviews.summary.total} opiniones` : "Sé la primera persona en compartir tu opinión."
					})] }), /* @__PURE__ */ jsx("button", {
						className: "outline-button",
						onClick: () => reviews.setIsFormOpen(true),
						children: "Escribir una opinión"
					})]
				}), reviews.reviews.length > 0 && /* @__PURE__ */ jsx("ul", {
					className: "mt-6 grid gap-5 md:grid-cols-2",
					children: reviews.reviews.map((review) => /* @__PURE__ */ jsxs("li", {
						className: "border-t border-border py-5",
						children: [
							/* @__PURE__ */ jsx("div", {
								className: "flex gap-1 text-primary",
								children: Array.from({ length: 5 }, (_, i) => /* @__PURE__ */ jsx(Star, {
									size: 13,
									fill: i < review.rating ? "currentColor" : "none"
								}, i))
							}),
							/* @__PURE__ */ jsx("h3", {
								className: "mt-3 text-sm font-medium",
								children: review.reviewer_name || "Cliente de Impulso"
							}),
							/* @__PURE__ */ jsx("p", {
								className: "mt-2 text-sm leading-6 text-muted-foreground",
								children: review.comment
							})
						]
					}, review.id))
				})]
			}),
			message && /* @__PURE__ */ jsx("p", {
				role: "status",
				className: "mt-4 text-sm text-primary",
				children: message
			}),
			/* @__PURE__ */ jsx(Dialog, {
				open: reviews.isFormOpen,
				onOpenChange: reviews.setIsFormOpen,
				children: /* @__PURE__ */ jsxs(DialogContent, {
					className: "max-h-[90dvh] overflow-y-auto !rounded-md",
					children: [
						/* @__PURE__ */ jsx(DialogTitle, { children: "Tu opinión cuenta" }),
						/* @__PURE__ */ jsxs(DialogDescription, { children: [
							"Comparte tu experiencia con ",
							product.title,
							". Tu correo no se publicará."
						] }),
						reviews.isFormOpen && /* @__PURE__ */ jsx(ReviewForm, {
							prefill: reviews.prefill,
							busy: reviews.isSubmitting,
							submit: async (values) => {
								const result = await reviews.submit(values);
								setMessage(result === "published" ? "Gracias, tu opinión se ha publicado." : result === "pending" ? "Gracias. Tu opinión aparecerá cuando sea aprobada." : "Ya hay una opinión de este correo para este producto.");
								return result;
							}
						}, `${product.id}-${reviews.prefill.email}-${reviews.prefill.rating}`)
					]
				})
			})
		]
	});
}
function ReviewForm({ prefill, busy, submit }) {
	const [rating, setRating] = useState(prefill.rating);
	const [error, setError] = useState("");
	return /* @__PURE__ */ jsxs("form", {
		className: "grid gap-4",
		onSubmit: async (e) => {
			e.preventDefault();
			setError("");
			if (!rating) {
				setError("Selecciona una calificación.");
				return;
			}
			const values = new FormData(e.currentTarget);
			try {
				if (await submit({
					rating,
					email: String(values.get("email") || ""),
					reviewerName: String(values.get("name") || ""),
					comment: String(values.get("comment") || "")
				}) === "already_reviewed") setError("Ya has enviado una opinión para este producto.");
			} catch {
				setError("No se pudo enviar tu opinión. Inténtalo de nuevo.");
			}
		},
		children: [
			/* @__PURE__ */ jsxs("fieldset", { children: [/* @__PURE__ */ jsx("legend", {
				className: "mb-2 text-sm",
				children: "Calificación"
			}), /* @__PURE__ */ jsx("div", {
				className: "flex gap-2",
				children: [
					1,
					2,
					3,
					4,
					5
				].map((n) => /* @__PURE__ */ jsx("button", {
					type: "button",
					"aria-label": `${n} estrellas`,
					"aria-pressed": rating === n,
					onClick: () => setRating(n),
					className: "flex h-11 w-11 items-center justify-center text-primary",
					children: /* @__PURE__ */ jsx(Star, {
						size: 24,
						fill: rating >= n ? "currentColor" : "none"
					})
				}, n))
			})] }),
			/* @__PURE__ */ jsxs("label", {
				className: "grid gap-2 text-xs",
				children: ["Nombre (opcional)", /* @__PURE__ */ jsx("input", {
					name: "name",
					defaultValue: prefill.reviewerName,
					maxLength: 255,
					className: "h-11 rounded-sm border bg-background px-3"
				})]
			}),
			/* @__PURE__ */ jsxs("label", {
				className: "grid gap-2 text-xs",
				children: ["Correo electrónico", /* @__PURE__ */ jsx("input", {
					name: "email",
					type: "email",
					defaultValue: prefill.email,
					required: true,
					className: "h-11 rounded-sm border bg-background px-3"
				})]
			}),
			/* @__PURE__ */ jsxs("label", {
				className: "grid gap-2 text-xs",
				children: ["Tu experiencia (opcional)", /* @__PURE__ */ jsx("textarea", {
					name: "comment",
					maxLength: 1e3,
					rows: 4,
					className: "rounded-sm border bg-background p-3"
				})]
			}),
			error && /* @__PURE__ */ jsx("p", {
				role: "alert",
				className: "text-sm text-destructive",
				children: error
			}),
			/* @__PURE__ */ jsx("button", {
				disabled: busy,
				className: "primary-button",
				children: busy ? "Enviando…" : "Enviar opinión"
			})
		]
	});
}
// src/routes/product.$handle.tsx
var product_$handle_exports = /* @__PURE__ */ __exportAll({
	default: () => product_$handle_default,
	loader: () => loader$2,
	meta: () => meta$4
});
async function loader$2({ params }) {
	try {
		const product = await getProductByHandle(params.handle);
		if (product.type.value === "subscription") throw new Response("No encontrado", { status: 404 });
		const related = [...product.related_products].filter((r) => r.related_type === "category").sort((a, b) => a.position - b.position)[0];
		return {
			product,
			products: related ? (await getProducts({
				...related.related_id === "all-products" ? {} : { collection_ids: related.related_id },
				limit: 5,
				exclude_types: "subscription"
			})).products.filter((p) => p.id !== product.id) : [],
			relatedTitle: related?.section_title
		};
	} catch (error) {
		if (error instanceof EcommerceApiError && error.status === 404) throw new Response("No encontrado", { status: 404 });
		throw error;
	}
}
function meta$4({ matches, location, loaderData }) {
	if (!loaderData) return seo({
		matches,
		location
	}, {
		title: "Producto no encontrado — Impulso Market",
		description: "Este producto no está disponible. Descubre la selección de proteínas, ropa y accesorios de Impulso Market.",
		noindex: true
	});
	const { product } = loaderData;
	return seo({
		matches,
		location
	}, {
		title: product.seo.title,
		description: product.seo.description,
		image: product.seo.image,
		noindex: product.seo.noindex,
		jsonLd: {
			"@context": "https://schema.org",
			"@type": "Product",
			name: product.title,
			description: product.seo.description,
			...product.seo.image ? { image: product.seo.image } : {},
			offers: {
				"@type": "Offer",
				url: absoluteUrl(siteOriginFrom(matches), location.pathname),
				price: toPriceUnits(product.price_in_cents, product.currency_info),
				priceCurrency: product.currency.toUpperCase(),
				availability: product.purchasable ? "https://schema.org/InStock" : "https://schema.org/OutOfStock"
			},
			...product.reviews_analytics && product.reviews_analytics.total_reviews > 0 ? { aggregateRating: {
				"@type": "AggregateRating",
				ratingValue: product.reviews_analytics.average_rating,
				reviewCount: product.reviews_analytics.total_reviews
			} } : {}
		}
	});
}
var product_$handle_default = UNSAFE_withComponentProps(function ProductPage({ loaderData }) {
	return /* @__PURE__ */ jsxs("main", { children: [
		/* @__PURE__ */ jsx(ProductDetails, { product: loaderData.product }, loaderData.product.id),
		/* @__PURE__ */ jsx(ProductReviews, { product: loaderData.product }),
		loaderData.products.length > 0 && /* @__PURE__ */ jsx(Featured, {
			products: loaderData.products,
			unavailable: false,
			title: loaderData.relatedTitle || "También te puede gustar."
		})
	] });
});
// src/hooks/use-state-reset-on-back.ts
/**
* `useState` that goes back to `initial` when the browser restores the page from
* its back-forward cache, as on Back from the hosted checkout. Use it for a busy
* flag set before `window.location.href = url`: a plain `useState` comes back
* still busy, leaving the button disabled until a reload.
*/
function useStateResetOnBack(initial) {
	const state = useState(initial);
	const [, setValue] = state;
	useEffect(() => {
		const resetOnRestore = (event) => {
			if (event.persisted) setValue(initial);
		};
		window.addEventListener("pageshow", resetOnRestore);
		return () => window.removeEventListener("pageshow", resetOnRestore);
	}, [initial, setValue]);
	return state;
}
// src/hooks/use-ecommerce-checkout.ts
var findShortages = async (lines) => {
	const tracked = lines.filter((line) => line.manageInventory);
	if (!tracked.length) return [];
	const { variants } = await getProductQuantities({
		fields: "inventory_quantity",
		product_ids: [...new Set(tracked.map((line) => line.productId))]
	});
	const stock = new Map(variants.map((variant) => [variant.id, variant.inventory_quantity ?? 0]));
	return tracked.map((line) => ({
		line,
		available: Math.max(0, stock.get(line.variantId) ?? 0)
	})).filter(({ line, available }) => line.quantity > available);
};
/**
* The checkout button's logic: re-checks live stock for tracked variants, then
* hands the cart to the store's hosted checkout and redirects. The cart is left
* intact, because the buyer may come back from `/checkout/cancelled`; only
* `/checkout/success` clears it.
*
*   const checkout = useEcommerceCheckout();
*   <button disabled={!lines.length || checkout.isBusy} onClick={() => checkout.start()}>…</button>
*   {checkout.shortages.map(({ line, available }) => …"only {available} left"…)}
*   <button onClick={checkout.applyAvailableStock}>…</button>
*
* `start` stops with `status` 'error' and fills `shortages` when stock ran out
* since the cart was filled; nothing is charged. Any other failure leaves the
* raw `error` for the page to explain in its own words.
*/
function useEcommerceCheckout() {
	const { lines, setQuantity, removeLine } = useCart();
	const [status, setStatus] = useStateResetOnBack("idle");
	const [shortages, setShortages] = useState([]);
	const [error, setError] = useState(null);
	const start = useCallback(async ({ customer, locale, successPath = "/checkout/success", cancelPath = "/checkout/cancelled" } = {}) => {
		if (!lines.length) return;
		setStatus("checking");
		setShortages([]);
		setError(null);
		try {
			const found = await findShortages(lines);
			if (found.length) {
				setShortages(found);
				setStatus("error");
				return;
			}
			const { url } = await initializeCheckout({
				items: lines.map((line) => ({
					variant_id: line.variantId,
					quantity: line.quantity,
					...line.donationAmountInCents ? { donation_amount: line.donationAmountInCents } : {}
				})),
				successUrl: `${window.location.origin}${successPath}`,
				cancelUrl: `${window.location.origin}${cancelPath}`,
				locale,
				customer
			});
			setStatus("redirecting");
			window.location.href = url;
		} catch (checkoutError) {
			setError(checkoutError);
			setStatus("error");
		}
	}, [lines]);
	/** Lowers each short line to what is left, removing sold-out ones, so the buyer can try again. */
	const applyAvailableStock = useCallback(() => {
		shortages.forEach(({ line, available }) => {
			if (available > 0) setQuantity(cartLineKey(line), available);
			else removeLine(cartLineKey(line));
		});
		setShortages([]);
		setStatus("idle");
	}, [
		shortages,
		setQuantity,
		removeLine
	]);
	return {
		start,
		status,
		isBusy: status === "checking" || status === "redirecting",
		shortages,
		error,
		applyAvailableStock
	};
}
// src/components/cart/cart-content.tsx
function CartContent() {
	const cart = useCart();
	const checkout = useEcommerceCheckout();
	useEffect(() => {
		if (!cart.isLoading && cart.lines.length) EcommerceTrackingEvent.ViewCart, cart.lines.map((line) => ({
			product: {
				id: line.productId,
				title: line.title
			},
			variant: {
				id: line.variantId,
				price_in_cents: line.priceInCents,
				currency_info: line.currencyInfo
			},
			quantity: line.quantity
		}));
	}, [cart.isLoading, cart.lines]);
	return /* @__PURE__ */ jsxs("section", {
		className: "site-width min-h-[65dvh] py-12",
		children: [
			/* @__PURE__ */ jsxs(Link, {
				to: "/tienda",
				className: "mb-9 inline-flex items-center gap-2 text-xs text-muted-foreground",
				children: [/* @__PURE__ */ jsx(ArrowLeft, { size: 14 }), " Seguir explorando"]
			}),
			/* @__PURE__ */ jsx("p", {
				className: "eyebrow mb-3 text-muted-foreground",
				children: "TUS PRÓXIMOS FAVORITOS"
			}),
			/* @__PURE__ */ jsx("h1", {
				className: "section-title mb-10",
				children: "Mi carrito."
			}),
			cart.isLoading ? /* @__PURE__ */ jsxs("div", {
				role: "status",
				"aria-label": "Cargando carrito",
				className: "grid gap-5",
				children: [/* @__PURE__ */ jsx("div", { className: "h-28 animate-pulse bg-muted" }), /* @__PURE__ */ jsx("div", { className: "h-28 animate-pulse bg-muted" })]
			}) : !cart.lines.length ? /* @__PURE__ */ jsxs("div", {
				className: "flex flex-col items-center border-y border-border py-16 text-center",
				children: [
					/* @__PURE__ */ jsx(ShoppingBag, {
						size: 44,
						strokeWidth: 1,
						className: "mb-6 text-primary"
					}),
					/* @__PURE__ */ jsx("h2", {
						className: "text-2xl font-semibold tracking-tight",
						children: "Tu siguiente impulso empieza aquí."
					}),
					/* @__PURE__ */ jsx("p", {
						className: "mb-7 mt-3 text-sm text-muted-foreground",
						children: "Tu carrito está vacío. Vamos a encontrar algo para ti."
					}),
					/* @__PURE__ */ jsxs(Link, {
						to: "/tienda",
						className: "primary-button",
						children: ["Explorar la tienda", /* @__PURE__ */ jsx(ArrowUpRight, { size: 17 })]
					})
				]
			}) : /* @__PURE__ */ jsxs("div", {
				className: "grid gap-12 lg:grid-cols-[1.5fr_1fr]",
				children: [/* @__PURE__ */ jsx("div", {
					className: "border-t border-border",
					children: cart.lines.map((line) => /* @__PURE__ */ jsxs("article", {
						className: "flex gap-4 border-b border-border py-6 sm:gap-6",
						children: [
							line.image ? /* @__PURE__ */ jsx("img", {
								src: line.image,
								alt: line.title,
								className: "h-24 w-24 rounded-sm bg-muted object-cover sm:h-28 sm:w-28"
							}) : /* @__PURE__ */ jsx("div", {
								className: "flex h-24 w-24 shrink-0 items-center justify-center bg-muted",
								children: /* @__PURE__ */ jsx(ShoppingBag, { size: 28 })
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "flex-1",
								children: [
									/* @__PURE__ */ jsx("h2", {
										className: "text-sm font-medium",
										children: line.title
									}),
									line.variantTitle && /* @__PURE__ */ jsx("p", {
										className: "mt-1 text-xs text-muted-foreground",
										children: line.variantTitle
									}),
									/* @__PURE__ */ jsx("p", {
										className: "mt-2 text-xs text-primary",
										children: formatCurrency(line.priceInCents, line.currencyInfo)
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "mt-4 flex items-center justify-between gap-4",
										children: [line.donationAmountInCents ? /* @__PURE__ */ jsx("span", {
											className: "text-xs",
											children: "Aportación única"
										}) : /* @__PURE__ */ jsxs("div", {
											className: "flex items-center rounded-sm border border-border",
											children: [
												/* @__PURE__ */ jsx("button", {
													"aria-label": `Reducir cantidad de ${line.title}`,
													className: "flex h-10 w-10 items-center justify-center",
													onClick: () => cart.setQuantity(cartLineKey(line), line.quantity - 1),
													children: /* @__PURE__ */ jsx(Minus, { size: 13 })
												}),
												/* @__PURE__ */ jsx("span", {
													className: "w-8 text-center text-xs",
													children: line.quantity
												}),
												/* @__PURE__ */ jsx("button", {
													"aria-label": `Aumentar cantidad de ${line.title}`,
													className: "flex h-10 w-10 items-center justify-center",
													onClick: () => cart.setQuantity(cartLineKey(line), line.quantity + 1),
													children: /* @__PURE__ */ jsx(Plus, { size: 13 })
												})
											]
										}), /* @__PURE__ */ jsx("button", {
											"aria-label": `Eliminar ${line.title}`,
											className: "flex h-10 w-10 items-center justify-center text-muted-foreground hover:text-primary",
											onClick: () => cart.removeLine(cartLineKey(line)),
											children: /* @__PURE__ */ jsx(Trash2, { size: 16 })
										})]
									})
								]
							}),
							/* @__PURE__ */ jsx("p", {
								className: "text-xs font-medium sm:text-sm",
								children: formatCurrency(line.priceInCents * line.quantity, line.currencyInfo)
							})
						]
					}, cartLineKey(line)))
				}), /* @__PURE__ */ jsxs("aside", {
					className: "h-fit rounded-sm bg-muted/60 p-6 md:p-8",
					children: [
						/* @__PURE__ */ jsx("h2", {
							className: "mb-7 text-xl font-semibold tracking-tight",
							children: "Resumen de tu compra"
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "flex justify-between text-sm",
							children: [/* @__PURE__ */ jsxs("span", { children: [
								"Subtotal (",
								cart.itemCount,
								" artículos)"
							] }), /* @__PURE__ */ jsx("span", { children: formatCurrency(cart.totalInCents, cart.currencyInfo) })]
						}),
						/* @__PURE__ */ jsx("p", {
							className: "mt-3 text-xs leading-6 text-muted-foreground",
							children: "El envío y cualquier cargo aplicable se mostrarán antes de confirmar el pedido."
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "mb-6 mt-6 flex justify-between border-t border-border pt-5 text-lg font-semibold",
							children: [/* @__PURE__ */ jsx("span", { children: "Subtotal" }), /* @__PURE__ */ jsx("span", { children: formatCurrency(cart.totalInCents, cart.currencyInfo) })]
						}),
						/* @__PURE__ */ jsx("p", {
							className: "mb-5 rounded-sm border border-border bg-background p-3 text-xs leading-6 text-muted-foreground",
							children: PAYMENT_NOTICE
						}),
						/* @__PURE__ */ jsxs("button", {
							className: "primary-button w-full",
							disabled: checkout.isBusy,
							onClick: () => checkout.start({ locale: "es" }),
							children: [checkout.isBusy ? "Preparando pago…" : "Continuar al pago", /* @__PURE__ */ jsx(ArrowUpRight, { size: 17 })]
						}),
						checkout.error != null && /* @__PURE__ */ jsx("p", {
							role: "alert",
							className: "mt-4 text-xs leading-6 text-destructive",
							children: "No pudimos iniciar el pago. Los pagos pueden no estar habilitados todavía. Tu carrito sigue guardado; inténtalo más tarde."
						}),
						checkout.shortages.length > 0 && /* @__PURE__ */ jsxs("div", {
							className: "mt-4 text-xs leading-6",
							children: [
								/* @__PURE__ */ jsx("p", {
									role: "alert",
									children: "Cambió la disponibilidad:"
								}),
								checkout.shortages.map(({ line, available }) => /* @__PURE__ */ jsxs("p", { children: [
									line.title,
									": ",
									available,
									" disponibles."
								] }, cartLineKey(line))),
								/* @__PURE__ */ jsx("button", {
									className: "outline-button mt-3",
									onClick: checkout.applyAvailableStock,
									children: "Ajustar a las existencias"
								})
							]
						}),
						/* @__PURE__ */ jsxs("p", {
							className: "mt-5 flex items-center justify-center gap-2 text-[10px] text-muted-foreground",
							children: [/* @__PURE__ */ jsx(ShieldCheck, { size: 14 }), " El pago se realiza en el checkout de la tienda."]
						})
					]
				})]
			})
		]
	});
}
// src/routes/cart.tsx
var cart_exports = /* @__PURE__ */ __exportAll({
	default: () => cart_default,
	meta: () => meta$3
});
function meta$3({ matches, location }) {
	return seo({
		matches,
		location
	}, {
		title: "Mi carrito — Impulso Market",
		description: "Revisa tus productos, ajusta las cantidades y continúa al checkout de Impulso Market. Tu selección se guarda mientras sigues explorando.",
		image: HERO_IMAGE,
		noindex: true
	});
}
var cart_default = UNSAFE_withComponentProps(function Cart() {
	return /* @__PURE__ */ jsx("main", { children: /* @__PURE__ */ jsx(CartContent, {}) });
});
// src/components/checkout/checkout-result.tsx
function CheckoutResult({ success }) {
	const [params] = useSearchParams();
	const booking = params.get("booking") === "1";
	const { isLoading, clear } = useCart();
	useEffect(() => {
		if (success && !isLoading && !booking) clear();
	}, [
		success,
		isLoading,
		booking,
		clear
	]);
	return /* @__PURE__ */ jsxs("section", {
		className: "site-width flex min-h-[65dvh] flex-col items-center justify-center py-20 text-center",
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "mb-7 flex h-16 w-16 items-center justify-center rounded-full bg-secondary text-primary",
				children: success ? /* @__PURE__ */ jsx(Check, { size: 30 }) : /* @__PURE__ */ jsx(ArrowLeft, { size: 27 })
			}),
			/* @__PURE__ */ jsx("p", {
				className: "eyebrow mb-4 text-muted-foreground",
				children: "IMPULSO MARKET"
			}),
			/* @__PURE__ */ jsx("h1", {
				className: "section-title",
				children: success ? booking ? "Tu cita está reservada." : "Gracias por tu pedido." : "Tu carrito te está esperando."
			}),
			/* @__PURE__ */ jsx("p", {
				className: "mt-6 max-w-lg text-sm leading-7 text-muted-foreground",
				children: success ? booking ? "Recibirás un correo con la confirmación y los detalles de tu cita. Los productos de tu carrito siguen guardados." : "Hemos recibido tu pedido. Recibirás la confirmación por correo con los detalles y el estado del pago. Si elegiste un pago manual, sigue las instrucciones del checkout." : "No se realizó ningún cargo. Los productos siguen en tu carrito para que puedas continuar cuando quieras."
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "mt-8 flex flex-wrap justify-center gap-3",
				children: [!success && /* @__PURE__ */ jsxs(Link, {
					className: "primary-button",
					to: "/carrito",
					children: ["Volver a mi carrito", /* @__PURE__ */ jsx(ArrowUpRight, { size: 17 })]
				}), /* @__PURE__ */ jsxs(Link, {
					className: success ? "primary-button" : "outline-button",
					to: "/tienda",
					children: [success ? "Seguir explorando" : "Volver a la tienda", /* @__PURE__ */ jsx(ArrowUpRight, { size: 17 })]
				})]
			})
		]
	});
}
// src/routes/checkout.success.tsx
var checkout_success_exports = /* @__PURE__ */ __exportAll({
	default: () => checkout_success_default,
	meta: () => meta$2
});
function meta$2({ matches, location }) {
	return seo({
		matches,
		location
	}, {
		title: "Gracias por tu pedido — Impulso Market",
		description: "Gracias por elegir Impulso Market. Consulta tu correo para revisar los detalles de tu pedido y el estado del pago.",
		image: HERO_IMAGE,
		noindex: true
	});
}
var checkout_success_default = UNSAFE_withComponentProps(function Success() {
	return /* @__PURE__ */ jsx("main", { children: /* @__PURE__ */ jsx(CheckoutResult, { success: true }) });
});
// src/routes/checkout.cancelled.tsx
var checkout_cancelled_exports = /* @__PURE__ */ __exportAll({
	default: () => checkout_cancelled_default,
	meta: () => meta$1
});
function meta$1({ matches, location }) {
	return seo({
		matches,
		location
	}, {
		title: "Tu carrito sigue guardado — Impulso Market",
		description: "No se realizó ningún cargo. Tu selección sigue en el carrito de Impulso Market para que puedas continuar cuando quieras.",
		image: HERO_IMAGE,
		noindex: true
	});
}
var checkout_cancelled_default = UNSAFE_withComponentProps(function Cancelled() {
	return /* @__PURE__ */ jsx("main", { children: /* @__PURE__ */ jsx(CheckoutResult, { success: false }) });
});
// src/components/information/store-information.tsx
function StoreInformation() {
	return /* @__PURE__ */ jsx("section", {
		className: "site-width py-14",
		children: /* @__PURE__ */ jsxs("div", {
			className: "max-w-3xl",
			children: [
				/* @__PURE__ */ jsxs(Link, {
					to: "/",
					className: "mb-8 inline-flex items-center gap-2 text-xs text-muted-foreground",
					children: [/* @__PURE__ */ jsx(ArrowLeft, { size: 14 }), " Volver al inicio"]
				}),
				/* @__PURE__ */ jsx("p", {
					className: "eyebrow mb-4 text-muted-foreground",
					children: "ANTES DE COMPRAR"
				}),
				/* @__PURE__ */ jsx("h1", {
					className: "section-title mb-10",
					children: "Información de la tienda."
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "space-y-8 text-sm leading-7 text-muted-foreground",
					children: [
						/* @__PURE__ */ jsxs("section", { children: [/* @__PURE__ */ jsx("h2", {
							className: "mb-3 text-xl font-semibold text-foreground",
							children: "Una tienda en preparación"
						}), /* @__PURE__ */ jsx("p", { children: "Impulso Market reúne proteínas, ropa, tecnología, accesorios y tenis. Este catálogo inicial incluye productos, imágenes y precios de ejemplo. Antes de abrir las ventas se confirmarán el inventario, las especificaciones y los precios definitivos." })] }),
						/* @__PURE__ */ jsxs("section", { children: [/* @__PURE__ */ jsx("h2", {
							className: "mb-3 text-xl font-semibold text-foreground",
							children: "Pagos"
						}), /* @__PURE__ */ jsxs("p", { children: [PAYMENT_NOTICE, " Los métodos disponibles se mostrarán en el checkout cuando se active la venta. Un pedido con pago manual permanece pendiente hasta que la tienda confirme su recepción."] })] }),
						/* @__PURE__ */ jsxs("section", { children: [/* @__PURE__ */ jsx("h2", {
							className: "mb-3 text-xl font-semibold text-foreground",
							children: "Envíos, cambios y contacto"
						}), /* @__PURE__ */ jsx("p", { children: "Las zonas de entrega, costos, plazos y condiciones de cambios y devoluciones están por definir. También se publicará aquí el correo de atención al cliente. No realices un pago hasta que esta información esté disponible y hayas revisado las condiciones de tu pedido." })] }),
						/* @__PURE__ */ jsxs("section", { children: [
							/* @__PURE__ */ jsx("h2", {
								className: "mb-3 text-xl font-semibold text-foreground",
								children: "Privacidad y cookies"
							}),
							/* @__PURE__ */ jsx("p", { children: "El carrito se guarda en tu navegador para conservar tu selección. Al realizar una compra, el checkout de la tienda solicitará los datos necesarios para procesar el pedido. Los datos de tarjeta se introducen en el checkout, no en las páginas de esta tienda." }),
							/* @__PURE__ */ jsx("p", {
								className: "mt-3",
								children: "Puedes aceptar o rechazar las cookies opcionales de analítica, marketing y analítica de la plataforma. Hostinger utiliza Amplitude para entender y mejorar la tienda y el pago sin identificarte directamente."
							}),
							/* @__PURE__ */ jsx("button", {
								className: "outline-button mt-4",
								onClick: openCookiePreferences,
								children: "Configurar cookies"
							})
						] }),
						/* @__PURE__ */ jsxs("section", { children: [/* @__PURE__ */ jsx("h2", {
							className: "mb-3 text-xl font-semibold text-foreground",
							children: "Uso de suplementos"
						}), /* @__PURE__ */ jsx("p", { children: "Revisa los ingredientes, alérgenos y advertencias del fabricante. Los suplementos no sustituyen una dieta equilibrada. Consulta con un profesional de salud si tienes alguna condición médica o duda sobre su uso." })] })
					]
				})
			]
		})
	});
}
// src/routes/information.tsx
var information_exports = /* @__PURE__ */ __exportAll({
	default: () => information_default,
	meta: () => meta
});
function meta({ matches, location }) {
	return seo({
		matches,
		location
	}, {
		title: "Información, pagos y privacidad — Impulso Market",
		description: "Consulta el estado de la tienda, los próximos métodos de pago, la información de envíos y nuestras preferencias de privacidad y cookies.",
		image: HERO_IMAGE
	});
}
var information_default = UNSAFE_withComponentProps(function Information() {
	return /* @__PURE__ */ jsx("main", { children: /* @__PURE__ */ jsx(StoreInformation, {}) });
});
// src/routes/sitemap.xml.ts
var sitemap_xml_exports = /* @__PURE__ */ __exportAll({ loader: () => loader$1 });
var STATIC_PATHS = [
	"/",
	"/tienda",
	"/informacion"
];
function escapeXml(value) {
	return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll("\"", "&quot;").replaceAll("'", "&apos;");
}
function toLoc(origin, path) {
	return `${origin}${path.startsWith("/") ? path : `/${path}`}`;
}
var DEPLOYED_AT = void 0;
function serializeSitemap(origin, entries) {
	return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.map((entry) => {
		const loc = escapeXml(toLoc(origin, entry.path));
		const date = entry.lastmod || DEPLOYED_AT;
		return `\t<url>\n\t\t<loc>${loc}</loc>${date ? `\n\t\t<lastmod>${escapeXml(date)}</lastmod>` : ""}\n\t</url>`;
	}).join("\n")}\n</urlset>\n`;
}
/**
* Public dynamic URLs (blog posts, PDPs, articles).
* Return `{ path, lastmod }` in the same change that adds a collection.
* Return `[]` only while the site has no public records; clear those URLs
* again in the same change that removes the collection.
*/
async function getDynamicEntries() {
	const entries = [];
	const seen = /* @__PURE__ */ new Set();
	let offset = 0;
	while (true) {
		const { products, count } = await getProducts({
			limit: 2e3,
			offset,
			exclude_types: "subscription"
		});
		for (const product of products) if (!seen.has(product.id) && product.url_handle && !product.seo.noindex) {
			seen.add(product.id);
			entries.push({
				path: `/producto/${product.url_handle}`,
				lastmod: product.updated_at || void 0
			});
		}
		offset += products.length;
		if (!products.length || offset >= count) break;
	}
	return entries;
}
async function loader$1({ request }) {
	const origin = siteOrigin(request);
	const entries = [...STATIC_PATHS.map((path) => ({ path })), ...await getDynamicEntries()];
	return new Response(serializeSitemap(origin, entries), { headers: {
		"Content-Type": "application/xml; charset=utf-8",
		"Cache-Control": "public, max-age=3600"
	} });
}
// src/lib/api.server.ts
function apiError(status, message) {
	return Response.json({ error: message }, { status });
}
function withApi(handler) {
	return handler;
}
// src/routes/api.$.ts
var api_$_exports = /* @__PURE__ */ __exportAll({
	action: () => action,
	loader: () => loader
});
/**
* Unmatched `/api/*` paths answer with JSON instead of React Router's HTML
* error document. More specific `/api/...` routes always win over this one.
*/
var notFound = withApi(async () => apiError(404, "Route not found"));
var loader = notFound;
var action = notFound;
// \0virtual:react-router/server-manifest
var server_manifest_default = {
	"entry": {
		"module": "/assets/entry.client-DJk8EEH2.js",
		"imports": ["/assets/jsx-runtime-DgMboOdp.js", "/assets/react-dom-D94yocbi.js"],
		"css": []
	},
	"routes": {
		"root": {
			"id": "root",
			"parentId": void 0,
			"path": "",
			"index": void 0,
			"caseSensitive": void 0,
			"hasAction": false,
			"hasLoader": true,
			"hasClientAction": false,
			"hasClientLoader": false,
			"hasClientMiddleware": false,
			"hasDefaultExport": true,
			"hasErrorBoundary": true,
			"module": "/assets/root-vvrzZotm.js",
			"imports": [
				"/assets/jsx-runtime-DgMboOdp.js",
				"/assets/react-dom-D94yocbi.js",
				"/assets/createLucideIcon-Bea-NGaF.js",
				"/assets/arrow-up-right-DwoMHdtT.js",
				"/assets/search-Bi2zSeRV.js",
				"/assets/shopping-bag-BXDE6MEB.js",
				"/assets/x-CuL_wRnL.js",
				"/assets/cookie-consent-DB4ZMZxa.js"
			],
			"css": [],
			"clientActionModule": void 0,
			"clientLoaderModule": void 0,
			"clientMiddlewareModule": void 0,
			"hydrateFallbackModule": void 0
		},
		"routes/home": {
			"id": "routes/home",
			"parentId": "root",
			"path": void 0,
			"index": true,
			"caseSensitive": void 0,
			"hasAction": false,
			"hasLoader": true,
			"hasClientAction": false,
			"hasClientLoader": false,
			"hasClientMiddleware": false,
			"hasDefaultExport": true,
			"hasErrorBoundary": false,
			"module": "/assets/home-DsxAY9Ou.js",
			"imports": [
				"/assets/jsx-runtime-DgMboOdp.js",
				"/assets/store-cka-5Mh_.js",
				"/assets/createLucideIcon-Bea-NGaF.js",
				"/assets/arrow-up-right-DwoMHdtT.js",
				"/assets/featured-9a-OW1_6.js",
				"/assets/product-card-DGlcpFAR.js",
				"/assets/plus-DMHJEGqV.js",
				"/assets/check-CMh4Mqfm.js"
			],
			"css": [],
			"clientActionModule": void 0,
			"clientLoaderModule": void 0,
			"clientMiddlewareModule": void 0,
			"hydrateFallbackModule": void 0
		},
		"routes/shop": {
			"id": "routes/shop",
			"parentId": "root",
			"path": "tienda",
			"index": void 0,
			"caseSensitive": void 0,
			"hasAction": false,
			"hasLoader": true,
			"hasClientAction": false,
			"hasClientLoader": false,
			"hasClientMiddleware": false,
			"hasDefaultExport": true,
			"hasErrorBoundary": false,
			"module": "/assets/shop-Bf1ApKQV.js",
			"imports": [
				"/assets/jsx-runtime-DgMboOdp.js",
				"/assets/store-cka-5Mh_.js",
				"/assets/createLucideIcon-Bea-NGaF.js",
				"/assets/search-Bi2zSeRV.js",
				"/assets/arrow-left-Btt9Jl-G.js",
				"/assets/product-card-DGlcpFAR.js",
				"/assets/arrow-up-right-DwoMHdtT.js",
				"/assets/plus-DMHJEGqV.js",
				"/assets/check-CMh4Mqfm.js"
			],
			"css": [],
			"clientActionModule": void 0,
			"clientLoaderModule": void 0,
			"clientMiddlewareModule": void 0,
			"hydrateFallbackModule": void 0
		},
		"routes/product.$handle": {
			"id": "routes/product.$handle",
			"parentId": "root",
			"path": "producto/:handle",
			"index": void 0,
			"caseSensitive": void 0,
			"hasAction": false,
			"hasLoader": true,
			"hasClientAction": false,
			"hasClientLoader": false,
			"hasClientMiddleware": false,
			"hasDefaultExport": true,
			"hasErrorBoundary": false,
			"module": "/assets/product._handle-BhDbMDYz.js",
			"imports": [
				"/assets/jsx-runtime-DgMboOdp.js",
				"/assets/arrow-up-right-DwoMHdtT.js",
				"/assets/store-cka-5Mh_.js",
				"/assets/createLucideIcon-Bea-NGaF.js",
				"/assets/arrow-left-Btt9Jl-G.js",
				"/assets/check-CMh4Mqfm.js",
				"/assets/minus-BCsXgDhx.js",
				"/assets/plus-DMHJEGqV.js",
				"/assets/product-card-DGlcpFAR.js",
				"/assets/react-dom-D94yocbi.js",
				"/assets/x-CuL_wRnL.js",
				"/assets/featured-9a-OW1_6.js"
			],
			"css": [],
			"clientActionModule": void 0,
			"clientLoaderModule": void 0,
			"clientMiddlewareModule": void 0,
			"hydrateFallbackModule": void 0
		},
		"routes/cart": {
			"id": "routes/cart",
			"parentId": "root",
			"path": "carrito",
			"index": void 0,
			"caseSensitive": void 0,
			"hasAction": false,
			"hasLoader": false,
			"hasClientAction": false,
			"hasClientLoader": false,
			"hasClientMiddleware": false,
			"hasDefaultExport": true,
			"hasErrorBoundary": false,
			"module": "/assets/cart-Bzsh-AIr.js",
			"imports": [
				"/assets/jsx-runtime-DgMboOdp.js",
				"/assets/store-cka-5Mh_.js",
				"/assets/createLucideIcon-Bea-NGaF.js",
				"/assets/arrow-left-Btt9Jl-G.js",
				"/assets/arrow-up-right-DwoMHdtT.js",
				"/assets/minus-BCsXgDhx.js",
				"/assets/plus-DMHJEGqV.js",
				"/assets/shopping-bag-BXDE6MEB.js"
			],
			"css": [],
			"clientActionModule": void 0,
			"clientLoaderModule": void 0,
			"clientMiddlewareModule": void 0,
			"hydrateFallbackModule": void 0
		},
		"routes/checkout.success": {
			"id": "routes/checkout.success",
			"parentId": "root",
			"path": "checkout/success",
			"index": void 0,
			"caseSensitive": void 0,
			"hasAction": false,
			"hasLoader": false,
			"hasClientAction": false,
			"hasClientLoader": false,
			"hasClientMiddleware": false,
			"hasDefaultExport": true,
			"hasErrorBoundary": false,
			"module": "/assets/checkout.success-CO-G5R5X.js",
			"imports": [
				"/assets/jsx-runtime-DgMboOdp.js",
				"/assets/store-cka-5Mh_.js",
				"/assets/checkout-result-Bb1OBfjY.js",
				"/assets/createLucideIcon-Bea-NGaF.js",
				"/assets/check-CMh4Mqfm.js",
				"/assets/arrow-up-right-DwoMHdtT.js",
				"/assets/arrow-left-Btt9Jl-G.js"
			],
			"css": [],
			"clientActionModule": void 0,
			"clientLoaderModule": void 0,
			"clientMiddlewareModule": void 0,
			"hydrateFallbackModule": void 0
		},
		"routes/checkout.cancelled": {
			"id": "routes/checkout.cancelled",
			"parentId": "root",
			"path": "checkout/cancelled",
			"index": void 0,
			"caseSensitive": void 0,
			"hasAction": false,
			"hasLoader": false,
			"hasClientAction": false,
			"hasClientLoader": false,
			"hasClientMiddleware": false,
			"hasDefaultExport": true,
			"hasErrorBoundary": false,
			"module": "/assets/checkout.cancelled-DXXeSGZL.js",
			"imports": [
				"/assets/jsx-runtime-DgMboOdp.js",
				"/assets/store-cka-5Mh_.js",
				"/assets/checkout-result-Bb1OBfjY.js",
				"/assets/createLucideIcon-Bea-NGaF.js",
				"/assets/check-CMh4Mqfm.js",
				"/assets/arrow-up-right-DwoMHdtT.js",
				"/assets/arrow-left-Btt9Jl-G.js"
			],
			"css": [],
			"clientActionModule": void 0,
			"clientLoaderModule": void 0,
			"clientMiddlewareModule": void 0,
			"hydrateFallbackModule": void 0
		},
		"routes/information": {
			"id": "routes/information",
			"parentId": "root",
			"path": "informacion",
			"index": void 0,
			"caseSensitive": void 0,
			"hasAction": false,
			"hasLoader": false,
			"hasClientAction": false,
			"hasClientLoader": false,
			"hasClientMiddleware": false,
			"hasDefaultExport": true,
			"hasErrorBoundary": false,
			"module": "/assets/information-CRi6iudE.js",
			"imports": [
				"/assets/jsx-runtime-DgMboOdp.js",
				"/assets/store-cka-5Mh_.js",
				"/assets/createLucideIcon-Bea-NGaF.js",
				"/assets/arrow-left-Btt9Jl-G.js",
				"/assets/cookie-consent-DB4ZMZxa.js"
			],
			"css": [],
			"clientActionModule": void 0,
			"clientLoaderModule": void 0,
			"clientMiddlewareModule": void 0,
			"hydrateFallbackModule": void 0
		},
		"routes/sitemap.xml": {
			"id": "routes/sitemap.xml",
			"parentId": "root",
			"path": "sitemap.xml",
			"index": void 0,
			"caseSensitive": void 0,
			"hasAction": false,
			"hasLoader": true,
			"hasClientAction": false,
			"hasClientLoader": false,
			"hasClientMiddleware": false,
			"hasDefaultExport": false,
			"hasErrorBoundary": false,
			"module": "/assets/sitemap.xml-BvRk9kiK.js",
			"imports": [],
			"css": [],
			"clientActionModule": void 0,
			"clientLoaderModule": void 0,
			"clientMiddlewareModule": void 0,
			"hydrateFallbackModule": void 0
		},
		"routes/api.$": {
			"id": "routes/api.$",
			"parentId": "root",
			"path": "api/*",
			"index": void 0,
			"caseSensitive": void 0,
			"hasAction": true,
			"hasLoader": true,
			"hasClientAction": false,
			"hasClientLoader": false,
			"hasClientMiddleware": false,
			"hasDefaultExport": false,
			"hasErrorBoundary": false,
			"module": "/assets/api._-BvRk9kiK.js",
			"imports": [],
			"css": [],
			"clientActionModule": void 0,
			"clientLoaderModule": void 0,
			"clientMiddlewareModule": void 0,
			"hydrateFallbackModule": void 0
		}
	},
	"url": "/assets/manifest-95fa9651.js",
	"version": "95fa9651",
	"sri": void 0
};
// \0virtual:react-router/server-build
var assetsBuildDirectory = "build\\client";
var basename = "/";
var future = {
	"unstable_customRouteDiscovery": false,
	"unstable_enableNodeReadableStream": false,
	"unstable_optimizeDeps": false
};
var ssr = true;
var unstable_apiOnly = false;
var unstable_apiServerOrigin = void 0;
var isSpaMode = false;
var prerender = [];
var routeDiscovery = {
	"mode": "lazy",
	"manifestPath": "/__manifest"
};
var publicPath = "/";
var entry = { module: entry_server_node_exports };
var routes = {
	"root": {
		id: "root",
		parentId: void 0,
		path: "",
		index: void 0,
		caseSensitive: void 0,
		module: root_exports
	},
	"routes/home": {
		id: "routes/home",
		parentId: "root",
		path: void 0,
		index: true,
		caseSensitive: void 0,
		module: home_exports
	},
	"routes/shop": {
		id: "routes/shop",
		parentId: "root",
		path: "tienda",
		index: void 0,
		caseSensitive: void 0,
		module: shop_exports
	},
	"routes/product.$handle": {
		id: "routes/product.$handle",
		parentId: "root",
		path: "producto/:handle",
		index: void 0,
		caseSensitive: void 0,
		module: product_$handle_exports
	},
	"routes/cart": {
		id: "routes/cart",
		parentId: "root",
		path: "carrito",
		index: void 0,
		caseSensitive: void 0,
		module: cart_exports
	},
	"routes/checkout.success": {
		id: "routes/checkout.success",
		parentId: "root",
		path: "checkout/success",
		index: void 0,
		caseSensitive: void 0,
		module: checkout_success_exports
	},
	"routes/checkout.cancelled": {
		id: "routes/checkout.cancelled",
		parentId: "root",
		path: "checkout/cancelled",
		index: void 0,
		caseSensitive: void 0,
		module: checkout_cancelled_exports
	},
	"routes/information": {
		id: "routes/information",
		parentId: "root",
		path: "informacion",
		index: void 0,
		caseSensitive: void 0,
		module: information_exports
	},
	"routes/sitemap.xml": {
		id: "routes/sitemap.xml",
		parentId: "root",
		path: "sitemap.xml",
		index: void 0,
		caseSensitive: void 0,
		module: sitemap_xml_exports
	},
	"routes/api.$": {
		id: "routes/api.$",
		parentId: "root",
		path: "api/*",
		index: void 0,
		caseSensitive: void 0,
		module: api_$_exports
	}
};
var allowedActionOrigins = false;
export { allowedActionOrigins, server_manifest_default as assets, assetsBuildDirectory, basename, entry, future, isSpaMode, prerender, publicPath, routeDiscovery, routes, ssr, unstable_apiOnly, unstable_apiServerOrigin };
