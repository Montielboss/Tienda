import { PassThrough } from "node:stream";
import { createReadableStreamFromReadable } from "@react-router/node";
import { Link, Links, Meta, NavLink, Outlet, Scripts, ScrollRestoration, ServerRouter, UNSAFE_withComponentProps, UNSAFE_withErrorBoundaryProps, isRouteErrorResponse, useLocation, useNavigation } from "react-router";
import { isbot } from "isbot";
import { renderToPipeableStream } from "react-dom/server";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Menu, Search, ShoppingBag, X } from "lucide-react";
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
// src/hooks/use-ecommerce-cart.tsx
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
	clientLoader: () => clientLoader,
	default: () => root_default,
	links: () => links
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
function clientLoader({ request }) {
	return { origin: typeof window !== "undefined" ? window.location.origin : new URL(request.url).origin };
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
			"hasLoader": false,
			"hasClientAction": false,
			"hasClientLoader": true,
			"hasClientMiddleware": false,
			"hasDefaultExport": true,
			"hasErrorBoundary": true,
			"module": "/assets/root-DRVQeWjl.js",
			"imports": [
				"/assets/jsx-runtime-DgMboOdp.js",
				"/assets/react-dom-D94yocbi.js",
				"/assets/createLucideIcon-Bea-NGaF.js",
				"/assets/arrow-up-right-Cm68q_8U.js",
				"/assets/search-Bi2zSeRV.js",
				"/assets/shopping-bag-BXDE6MEB.js",
				"/assets/x-CuL_wRnL.js",
				"/assets/cookie-consent-DB4ZMZxa.js",
				"/assets/ecommerce-api-B8AVvrLu.js"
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
			"hasLoader": false,
			"hasClientAction": false,
			"hasClientLoader": true,
			"hasClientMiddleware": false,
			"hasDefaultExport": true,
			"hasErrorBoundary": false,
			"module": "/assets/home-main-C7Gitejq.js",
			"imports": [
				"/assets/jsx-runtime-DgMboOdp.js",
				"/assets/store-cka-5Mh_.js",
				"/assets/createLucideIcon-Bea-NGaF.js",
				"/assets/arrow-up-right-Cm68q_8U.js",
				"/assets/featured-DZheimvM.js",
				"/assets/ecommerce-api-B8AVvrLu.js",
				"/assets/product-card-4gMrRqto.js",
				"/assets/plus-DMHJEGqV.js",
				"/assets/check-CMh4Mqfm.js"
			],
			"css": [],
			"clientActionModule": void 0,
			"clientLoaderModule": "/assets/home-client-loader-BGEON0R8.js",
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
			"hasLoader": false,
			"hasClientAction": false,
			"hasClientLoader": true,
			"hasClientMiddleware": false,
			"hasDefaultExport": true,
			"hasErrorBoundary": false,
			"module": "/assets/shop-main-CW6iQRIM.js",
			"imports": [
				"/assets/jsx-runtime-DgMboOdp.js",
				"/assets/store-cka-5Mh_.js",
				"/assets/createLucideIcon-Bea-NGaF.js",
				"/assets/search-Bi2zSeRV.js",
				"/assets/arrow-left-Btt9Jl-G.js",
				"/assets/product-card-4gMrRqto.js",
				"/assets/arrow-up-right-Cm68q_8U.js",
				"/assets/plus-DMHJEGqV.js",
				"/assets/check-CMh4Mqfm.js",
				"/assets/ecommerce-api-B8AVvrLu.js"
			],
			"css": [],
			"clientActionModule": void 0,
			"clientLoaderModule": "/assets/shop-client-loader-DaITLm5Z.js",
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
			"hasLoader": false,
			"hasClientAction": false,
			"hasClientLoader": true,
			"hasClientMiddleware": false,
			"hasDefaultExport": true,
			"hasErrorBoundary": false,
			"module": "/assets/product._handle-main-Bk9TwBJK.js",
			"imports": [
				"/assets/jsx-runtime-DgMboOdp.js",
				"/assets/ecommerce-api-B8AVvrLu.js",
				"/assets/store-cka-5Mh_.js",
				"/assets/createLucideIcon-Bea-NGaF.js",
				"/assets/arrow-left-Btt9Jl-G.js",
				"/assets/arrow-up-right-Cm68q_8U.js",
				"/assets/check-CMh4Mqfm.js",
				"/assets/minus-BCsXgDhx.js",
				"/assets/plus-DMHJEGqV.js",
				"/assets/product-card-4gMrRqto.js",
				"/assets/react-dom-D94yocbi.js",
				"/assets/x-CuL_wRnL.js",
				"/assets/featured-DZheimvM.js"
			],
			"css": [],
			"clientActionModule": void 0,
			"clientLoaderModule": "/assets/product._handle-client-loader-TQK0rBwG.js",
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
			"module": "/assets/cart-il-CeUDr.js",
			"imports": [
				"/assets/jsx-runtime-DgMboOdp.js",
				"/assets/store-cka-5Mh_.js",
				"/assets/createLucideIcon-Bea-NGaF.js",
				"/assets/arrow-left-Btt9Jl-G.js",
				"/assets/arrow-up-right-Cm68q_8U.js",
				"/assets/minus-BCsXgDhx.js",
				"/assets/plus-DMHJEGqV.js",
				"/assets/shopping-bag-BXDE6MEB.js",
				"/assets/ecommerce-api-B8AVvrLu.js"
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
			"module": "/assets/checkout.success-f-h52b5D.js",
			"imports": [
				"/assets/jsx-runtime-DgMboOdp.js",
				"/assets/store-cka-5Mh_.js",
				"/assets/checkout-result-BUs9kT6Q.js",
				"/assets/createLucideIcon-Bea-NGaF.js",
				"/assets/check-CMh4Mqfm.js",
				"/assets/arrow-up-right-Cm68q_8U.js",
				"/assets/arrow-left-Btt9Jl-G.js",
				"/assets/ecommerce-api-B8AVvrLu.js"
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
			"module": "/assets/checkout.cancelled-C1Wfm73D.js",
			"imports": [
				"/assets/jsx-runtime-DgMboOdp.js",
				"/assets/store-cka-5Mh_.js",
				"/assets/checkout-result-BUs9kT6Q.js",
				"/assets/createLucideIcon-Bea-NGaF.js",
				"/assets/check-CMh4Mqfm.js",
				"/assets/arrow-up-right-Cm68q_8U.js",
				"/assets/arrow-left-Btt9Jl-G.js",
				"/assets/ecommerce-api-B8AVvrLu.js"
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
		}
	},
	"url": "/assets/manifest-9fca52bc.js",
	"version": "9fca52bc",
	"sri": void 0
};
// \0virtual:react-router/server-build
var route1 = { default: () => null };
var route2 = { default: () => null };
var route3 = { default: () => null };
var route4 = { default: () => null };
var route5 = { default: () => null };
var route6 = { default: () => null };
var route7 = { default: () => null };
var assetsBuildDirectory = "build\\client";
var basename = "/";
var future = {
	"unstable_customRouteDiscovery": false,
	"unstable_enableNodeReadableStream": false,
	"unstable_optimizeDeps": false
};
var ssr = false;
var unstable_apiOnly = false;
var unstable_apiServerOrigin = void 0;
var isSpaMode = true;
var prerender = [];
var routeDiscovery = { "mode": "initial" };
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
		module: route1
	},
	"routes/shop": {
		id: "routes/shop",
		parentId: "root",
		path: "tienda",
		index: void 0,
		caseSensitive: void 0,
		module: route2
	},
	"routes/product.$handle": {
		id: "routes/product.$handle",
		parentId: "root",
		path: "producto/:handle",
		index: void 0,
		caseSensitive: void 0,
		module: route3
	},
	"routes/cart": {
		id: "routes/cart",
		parentId: "root",
		path: "carrito",
		index: void 0,
		caseSensitive: void 0,
		module: route4
	},
	"routes/checkout.success": {
		id: "routes/checkout.success",
		parentId: "root",
		path: "checkout/success",
		index: void 0,
		caseSensitive: void 0,
		module: route5
	},
	"routes/checkout.cancelled": {
		id: "routes/checkout.cancelled",
		parentId: "root",
		path: "checkout/cancelled",
		index: void 0,
		caseSensitive: void 0,
		module: route6
	},
	"routes/information": {
		id: "routes/information",
		parentId: "root",
		path: "informacion",
		index: void 0,
		caseSensitive: void 0,
		module: route7
	}
};
var allowedActionOrigins = false;
export { allowedActionOrigins, server_manifest_default as assets, assetsBuildDirectory, basename, entry, future, isSpaMode, prerender, publicPath, routeDiscovery, routes, ssr, unstable_apiOnly, unstable_apiServerOrigin };
