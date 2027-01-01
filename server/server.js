import { create_server } from './index.js';
const manifest = (() => {
function __memo(fn) {
	let value;
	return () => value ??= (value = fn());
}

return {
	app_dir: "_app",
	app_path: "_app",
	assets: new Set([".nojekyll","robots.txt"]),
	mime_types: {".txt":"text/plain"},
	client: {start:"_app/immutable/entry/start.Cy4SiMoV.js",app:"_app/immutable/entry/app.B_V8-vgj.js",imports:["_app/immutable/entry/start.Cy4SiMoV.js","_app/immutable/entry/payload.DSmR2FwN.js","_app/immutable/chunks/DUTjbZNf.js","_app/immutable/chunks/mzWWOUat.js","_app/immutable/chunks/xMh3wURB.js","_app/immutable/chunks/BfObxM3J.js","_app/immutable/chunks/fz1F-LCf.js","_app/immutable/chunks/QtQZnBOP.js","_app/immutable/entry/app.B_V8-vgj.js"],stylesheets:[],fonts:[],uses_env_dynamic_public:false},
	
	nodes: [
		__memo(() => import('./nodes/0.js')),
		__memo(() => import('./nodes/1.js')),
		__memo(() => import('./nodes/2.js')),
		__memo(() => import('./nodes/3.js')),
		__memo(() => import('./nodes/4.js')),
		__memo(() => import('./nodes/5.js')),
		__memo(() => import('./nodes/6.js'))
	],
	remotes: {
		
	},
	routes: [
		{
			id: "/",
			pattern: /^\/$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 2 },
			endpoint: null
		},
		{
			id: "/api/ai-settings",
			pattern: /^\/api\/ai-settings\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/ai-settings/_server.ts.js'))
		},
		{
			id: "/api/clients",
			pattern: /^\/api\/clients\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/clients/_server.ts.js'))
		},
		{
			id: "/api/clients/[clientId]",
			pattern: /^\/api\/clients\/([^/]+?)\/?$/,
			params: [{"name":"clientId","optional":false,"rest":false,"chained":false}],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/clients/_clientId_/_server.ts.js'))
		},
		{
			id: "/api/clients/[clientId]/impact",
			pattern: /^\/api\/clients\/([^/]+?)\/impact\/?$/,
			params: [{"name":"clientId","optional":false,"rest":false,"chained":false}],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/clients/_clientId_/impact/_server.ts.js'))
		},
		{
			id: "/api/routes",
			pattern: /^\/api\/routes\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/routes/_server.ts.js'))
		},
		{
			id: "/api/routes/[routeId]",
			pattern: /^\/api\/routes\/([^/]+?)\/?$/,
			params: [{"name":"routeId","optional":false,"rest":false,"chained":false}],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/routes/_routeId_/_server.ts.js'))
		},
		{
			id: "/api/routes/[routeId]/impact",
			pattern: /^\/api\/routes\/([^/]+?)\/impact\/?$/,
			params: [{"name":"routeId","optional":false,"rest":false,"chained":false}],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/routes/_routeId_/impact/_server.ts.js'))
		},
		{
			id: "/api/routes/[routeId]/verify",
			pattern: /^\/api\/routes\/([^/]+?)\/verify\/?$/,
			params: [{"name":"routeId","optional":false,"rest":false,"chained":false}],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/routes/_routeId_/verify/_server.ts.js'))
		},
		{
			id: "/posts",
			pattern: /^\/posts\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 3 },
			endpoint: null
		},
		{
			id: "/posts/actions",
			pattern: /^\/posts\/actions\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/posts/actions/_server.ts.js'))
		},
		{
			id: "/posts/new",
			pattern: /^\/posts\/new\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 5 },
			endpoint: null
		},
		{
			id: "/posts/[postId=integer]",
			pattern: /^\/posts\/([^/]+?)\/?$/,
			params: [{"name":"postId","matcher":"integer","optional":false,"rest":false,"chained":false}],
			page: { layouts: [0,], errors: [1,], leaf: 4 },
			endpoint: __memo(() => import('./entries/endpoints/posts/_postId_integer_/_server.ts.js'))
		},
		{
			id: "/posts/[postId=integer]/ai-settings",
			pattern: /^\/posts\/([^/]+?)\/ai-settings\/?$/,
			params: [{"name":"postId","matcher":"integer","optional":false,"rest":false,"chained":false}],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/posts/_postId_integer_/ai-settings/_server.ts.js'))
		},
		{
			id: "/posts/[postId=integer]/blocks/[blockId]/note",
			pattern: /^\/posts\/([^/]+?)\/blocks\/([^/]+?)\/note\/?$/,
			params: [{"name":"postId","matcher":"integer","optional":false,"rest":false,"chained":false},{"name":"blockId","optional":false,"rest":false,"chained":false}],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/posts/_postId_integer_/blocks/_blockId_/note/_server.ts.js'))
		},
		{
			id: "/posts/[postId=integer]/proposal",
			pattern: /^\/posts\/([^/]+?)\/proposal\/?$/,
			params: [{"name":"postId","matcher":"integer","optional":false,"rest":false,"chained":false}],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/posts/_postId_integer_/proposal/_server.ts.js'))
		},
		{
			id: "/posts/[postId=integer]/proposal/accept",
			pattern: /^\/posts\/([^/]+?)\/proposal\/accept\/?$/,
			params: [{"name":"postId","matcher":"integer","optional":false,"rest":false,"chained":false}],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/posts/_postId_integer_/proposal/accept/_server.ts.js'))
		},
		{
			id: "/settings",
			pattern: /^\/settings\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 6 },
			endpoint: null
		}
	],
	prerendered_routes: new Set([]),
	matchers: async () => {
		const { params } = await import('./entries/params.js');
		return params;
	},
	server_assets: {}
}
})();
export const server = create_server(manifest);