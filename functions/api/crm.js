// Made by v2/clients/habarzelia/publish.sh in mydashboard-template. Do not edit.
const FIELDS = [{
	key: "care",
	label: "טיפול שבועי",
	type: "select",
	default: "no",
	width: 120,
	options: [
		{
			value: "done",
			label: "טופל",
			tone: "green",
			synonyms: [
				"טופלו",
				"טופלה",
				"מטופל"
			]
		},
		{
			value: "no",
			label: "לא טופל",
			tone: "red",
			synonyms: [
				"לא טופלו",
				"לא טופלה",
				"לא מטופל"
			]
		},
		{
			value: "skip",
			label: "לא צריך",
			tone: "gray",
			synonyms: [
				"לא צריכים",
				"לא צריכה",
				"לא צריך טיפול"
			]
		}
	]
}, {
	key: "care_at",
	label: "תאריך טיפול שבועי",
	type: "date",
	readOnly: true,
	inTable: false,
	filterable: false,
	width: 120
}];
function withCare(config) {
	const { care, customers } = config;
	const at = customers?.fields.findIndex((f) => f.key === "status") ?? -1;
	if (!care || !customers || at < 0) return config;
	const fields = customers.fields.map((f) => f.key === "status" ? {
		...f,
		inTable: false,
		onCard: false
	} : f).toSpliced(at, 0, ...FIELDS);
	return {
		...config,
		care: void 0,
		customers: {
			...customers,
			fields
		}
	};
}
// src/config/debts.ts
const DEBT = "debt";
/** Every debt, open or paid. See src/data/debt.ts. */
const DEBT_LOG = "paid_debts";
const OWES = [{
	field: DEBT,
	op: "gt",
	value: 0
}];
/** The customers who owe something, in their own table. The figures and a quick filter show them there; only "חובות" opens the debts. */
const OWING = {
	id: "debt_owing",
	label: "עם חוב",
	where: OWES
};
/** The filters of the tables of debts. They stand there instead of those of the customers. */
const DEBT_PRESETS = [
	{
		id: "debt_all",
		label: "הכול",
		where: [{
			field: DEBT,
			op: "logged"
		}]
	},
	{
		id: "debt_open",
		label: "לא שולמו",
		where: [{
			field: DEBT,
			op: "owed"
		}]
	},
	{
		id: "debt_paid",
		label: "שולמו",
		where: [{
			field: DEBT,
			op: "paid"
		}]
	},
	{
		id: "debt_paid_month",
		label: "שולמו החודש",
		where: [{
			field: DEBT,
			op: "paid",
			value: "month"
		}]
	},
	{
		id: "debt_late",
		label: "מעל חודש",
		where: [{
			field: DEBT,
			op: "late"
		}]
	}
];
DEBT_PRESETS.find((p) => p.id === "debt_open").where;
function withDebts(config) {
	const { debts, customers } = config;
	if (!debts || !customers || debts.after && !customers.fields.some((f) => f.key === debts.after)) return config;
	const fields = [{
		key: DEBT,
		label: debts.label,
		type: "currency",
		onCard: true,
		width: 120,
		section: "debts",
		synonyms: [
			"חוב",
			"חייב",
			"יתרה"
		],
		paidTo: DEBT_LOG
	}, {
		key: DEBT_LOG,
		label: "היסטוריית חובות",
		type: "text",
		readOnly: true,
		inTable: false,
		filterable: false,
		width: 220,
		section: "debts"
	}];
	const at = customers.fields.findIndex((f) => f.key === debts.after) + 1 || customers.fields.length;
	return {
		...config,
		debts: void 0,
		customers: {
			...customers,
			fields: customers.fields.toSpliced(at, 0, ...fields),
			presets: [
				...DEBT_PRESETS,
				OWING,
				...customers.presets
			]
		},
		kpis: [
			...config.kpis,
			{
				id: "in_debt",
				label: "לקוחות עם חוב",
				entity: "customers",
				metric: "count",
				where: OWES
			},
			{
				id: "total_debt",
				label: "סך החובות",
				entity: "customers",
				metric: "sum",
				field: DEBT,
				where: OWES
			}
		]
	};
}
/** Columns the system adds to every tab. A client field may not reuse these names. */
const RESERVED_KEYS = [
	"id",
	"created_at",
	"updated_at",
	"customer_id",
	"lead_id",
	"checksum"
];
const entitiesOf = (c) => c.customers ? ["leads", "customers"] : ["leads"];
function configErrors(c) {
	const errors = [];
	const entities = entitiesOf(c);
	const field = (e, key) => c[e]?.fields.find((f) => f.key === key);
	const checkConditions = (e, list, where, anyText = false) => {
		for (const cond of list) {
			if ("stage" in cond) continue;
			const f = field(e, cond.field);
			if (!f && cond.field !== "created_at" && cond.field !== "updated_at") errors.push(`${where}: unknown field "${cond.field}" in ${e}`);
			else if ((cond.op === "paid" || cond.op === "logged" || cond.op === "owed" || cond.op === "late") && !f?.paidTo) errors.push(`${where}: "${cond.op}" is only for debts`);
			else if (!anyText && f?.type === "select" && cond.value !== void 0) {
				for (const v of [cond.value].flat()) if (!f.options?.some((o) => o.value === v)) errors.push(`${where}: "${v}" is not an option of ${e}.${f.key}`);
			}
		}
	};
	if (c.debts && !c.customers) errors.push("debts: there are no customers");
	if (c.care && !c.customers) errors.push("care: there are no customers");
	if (c.debts?.after && !field("customers", c.debts.after)) errors.push(`debts.after: unknown field "${c.debts.after}"`);
	if (!/^[a-z0-9]+$/.test(c.brand.slug)) errors.push("brand.slug may contain only a-z and 0-9");
	if (!/^#[0-9a-f]{6}$/i.test(c.brand.iconBackground)) errors.push("brand.iconBackground must be a colour like #0b6a8a");
	if (c.leads.sheetTab === c.customers?.sheetTab) errors.push("leads and customers need different sheetTab names");
	for (const e of entities) {
		const schema = c[e];
		const seen = /* @__PURE__ */ new Set();
		for (const f of schema.fields) {
			const at = `${e}.${f.key}`;
			if (!/^[a-z][a-z0-9_]*$/.test(f.key)) errors.push(`${at}: key must be snake_case English`);
			if (RESERVED_KEYS.includes(f.key)) errors.push(`${at}: this key is reserved for the system`);
			if (seen.has(f.key)) errors.push(`${at}: key appears twice`);
			seen.add(f.key);
			const options = f.options ?? [];
			if (f.type === "select" && !options.length) errors.push(`${at}: a select needs options`);
			const kept = f.paidTo === void 0 ? void 0 : field(e, f.paidTo);
			if (f.paidTo !== void 0 && (f.type !== "currency" || kept?.type !== "text" || !kept.readOnly)) errors.push(`${at}: paidTo is for a currency field, and must be a readOnly text field`);
			if (f.navigate && f.type !== "text") errors.push(`${at}: navigate is for a text field`);
			if (f.closed && (f.type !== "multiselect" || !options.length)) errors.push(`${at}: closed is for a multiselect with options`);
			if (f.closed && options.some((o) => /[,\n]/.test(o.label))) errors.push(`${at}: a comma separates the choices, so a label can't have one`);
			if (f.type === "order") {
				if (!options.length) errors.push(`${at}: an order needs its products as options`);
				if (options.some((o) => /[,\n]/.test(o.label))) errors.push(`${at}: a product's label can't have a comma`);
				const total = f.totalField === void 0 ? void 0 : field(e, f.totalField);
				if (f.totalField !== void 0 && (total?.type !== "number" || !total.readOnly)) errors.push(`${at}: totalField must be a readOnly number field`);
			}
			if (new Set(options.map((o) => o.value)).size !== options.length) errors.push(`${at}: two options share a value`);
			if (new Set(options.map((o) => o.label)).size !== options.length) errors.push(`${at}: two options share a label`);
			if (f.type === "select" && f.default !== void 0 && !options.some((o) => o.value === f.default)) errors.push(`${at}: default is not one of the options`);
		}
		if (!field(e, "name")) errors.push(`${e}: a "name" field is mandatory`);
		const status = field(e, "status");
		if (status?.type !== "select") errors.push(`${e}: a "status" field of type select is mandatory`);
		else if (status.options?.some((o) => !o.stage)) errors.push(`${e}.status: every option needs a stage`);
		checkConditions(e, [{
			field: schema.defaultSort.field,
			op: "notEmpty"
		}], `${e}.defaultSort`);
		for (const p of schema.presets) checkConditions(e, p.where, `${e} preset "${p.id}"`);
	}
	for (const e of entities) {
		const count = c.kpis.filter((k) => k.entity === e).length;
		if (!count || count > 4) errors.push(`kpis: between one and four for ${e}`);
	}
	for (const k of c.kpis) {
		if (!c[k.entity]) errors.push(`kpi "${k.id}": there are no ${k.entity}`);
		checkConditions(k.entity, [...k.where, ...k.of ?? []], `kpi "${k.id}"`);
		if (k.metric === "sum" && !["number", "currency"].includes(field(k.entity, k.field ?? "")?.type ?? "")) errors.push(`kpi "${k.id}": sum needs a number or currency field`);
	}
	for (const key of c.insights.breakdowns) {
		const f = field("leads", key);
		if (f?.type !== "select" && !(f?.type === "multiselect" && f.closed)) errors.push(`insights: "${key}" is not a select field, or a closed multiselect, of leads`);
	}
	if (c.insights.quotes) checkConditions("leads", [{
		field: "status",
		op: "is",
		value: c.insights.quotes.status
	}], "insights.quotes");
	if (c.insights.valueField && !["number", "currency"].includes(field("leads", c.insights.valueField)?.type ?? "")) errors.push("insights.valueField must be a number or currency field of leads");
	if (c.contactedStatus !== void 0) checkConditions("leads", [{
		field: "status",
		op: "is",
		value: c.contactedStatus
	}], "contactedStatus");
	if (c.customers && !c.conversion) errors.push("conversion is missing");
	if (c.customers && c.conversion) {
		for (const [to, from] of Object.entries(c.conversion.copy)) {
			if (!field("customers", to)) errors.push(`conversion: unknown customer field "${to}"`);
			if (!field("leads", from)) errors.push(`conversion: unknown lead field "${from}"`);
		}
		checkConditions("leads", [{
			field: "status",
			op: "is",
			value: c.conversion.leadStatus
		}], "conversion.leadStatus");
		checkConditions("customers", [{
			field: "status",
			op: "is",
			value: c.conversion.customerStatus
		}], "conversion.customerStatus");
	}
	if (new Set(c.whatsappTemplates.map((t) => t.id)).size !== c.whatsappTemplates.length) errors.push("whatsapp templates: two share an id");
	for (const t of c.whatsappTemplates) {
		if (!c[t.entity]) errors.push(`whatsapp template "${t.id}": there are no ${t.entity}`);
		if (t.where) checkConditions(t.entity, t.where, `whatsapp template "${t.id}"`, true);
		if (!!t.private !== !t.text) errors.push(`whatsapp template "${t.id}": ${t.private ? "a private text must not be in the config" : "the text is missing"}`);
		for (const [, key] of t.text.matchAll(/\{(\w+)\}/g)) if (key !== "brand" && !field(t.entity, key)) errors.push(`whatsapp template "${t.id}": unknown field "${key}"`);
	}
	return errors;
}
/** Stands in for the customers of a dashboard without them, so that the rest of the code needs no special cases. Never shown. */
const NO_CUSTOMERS = {
	sheetTab: "",
	labels: {
		one: "",
		many: "",
		add: ""
	},
	defaultSort: {
		field: "created_at",
		dir: "desc"
	},
	presets: [],
	fields: [{
		key: "name",
		label: "",
		type: "text"
	}, {
		key: "status",
		label: "",
		type: "select",
		options: [{
			value: "none",
			label: "",
			stage: "open"
		}]
	}]
};
function defineConfig(input) {
	const config = withDebts(withCare(input));
	const errors = configErrors(config);
	if (errors.length) throw new Error("dashboard.config.ts:\n- " + errors.join("\n- "));
	return {
		...config,
		entities: entitiesOf(config),
		customers: config.customers ?? NO_CUSTOMERS,
		conversion: config.conversion ?? {
			leadStatus: "",
			customerStatus: "",
			copy: {}
		},
		tasks: config.tasks ?? false,
		demo: {
			...config.demo,
			leads: config.demo.leads,
			customers: config.customers ? config.demo.customers ?? [] : []
		}
	};
}
// src/config/lead-presets.ts
const status = (value) => ({
	field: "status",
	op: "is",
	value
});
/** `booked` is the status of a lead that something was set with. The other three statuses have the same values everywhere. */
const leadPresets = (booked = {
	status: "scheduled",
	label: "נקבעו"
}) => [
	{
		id: "late",
		label: "מחכים מעל יומיים",
		where: [status("new"), {
			field: "created_at",
			op: "onOrBefore",
			value: "-3d"
		}]
	},
	{
		id: "today",
		label: "נכנסו היום",
		where: [{
			field: "created_at",
			op: "onOrAfter",
			value: "today"
		}]
	},
	{
		id: "this_week",
		label: "נכנסו השבוע",
		where: [{
			field: "created_at",
			op: "onOrAfter",
			value: "-6d"
		}]
	},
	{
		id: "contacted",
		label: "חזרתי אליהם",
		where: [status("contacted")]
	},
	{
		id: "booked",
		label: booked.label,
		where: [status(booked.status)]
	},
	{
		id: "lost",
		label: "לא רלוונטי",
		where: [status("lost")]
	}
];
var dashboard_config_default = defineConfig({
	brand: {
		name: "הברזליה",
		slug: "habarzeliacrm",
		siteUrl: "https://habarzelia.com",
		logo: {
			light: "brand/logo.svg",
			dark: "brand/logo-dark.svg"
		},
		iconBackground: "#212326",
		userName: "אמנון"
	},
	locale: {
		language: "he",
		direction: "rtl",
		timeZone: "Asia/Jerusalem",
		currency: "ILS",
		phoneCountryCode: "972"
	},
	theme: {
		font: {
			family: "Assistant",
			stylesheet: "brand/font.css"
		},
		radius: "0.5rem",
		light: {
			background: "#ffffff",
			foreground: "#212326",
			card: "#ffffff",
			"card-foreground": "#212326",
			popover: "#ffffff",
			"popover-foreground": "#212326",
			primary: "#212326",
			"primary-foreground": "#ffc14a",
			secondary: "#efeeeb",
			"secondary-foreground": "#212326",
			muted: "#f9f8f6",
			"muted-foreground": "#5d5f62",
			accent: "#ffe2a0",
			"accent-foreground": "#4a3100",
			destructive: "#b42318",
			border: "#dcdad5",
			input: "#cac7c0",
			ring: "#b87900"
		},
		dark: {
			background: "#1c1e21",
			foreground: "#ece7db",
			card: "#23262a",
			"card-foreground": "#ece7db",
			popover: "#292c31",
			"popover-foreground": "#ece7db",
			primary: "#f7ab00",
			"primary-foreground": "#1c1e21",
			secondary: "#33373c",
			"secondary-foreground": "#ece7db",
			muted: "#202326",
			"muted-foreground": "#b9b4aa",
			accent: "#453610",
			"accent-foreground": "#ffd98a",
			destructive: "#ff8a80",
			border: "#3b4046",
			input: "#4f555c",
			ring: "#f7ab00"
		},
		tones: {
			light: {
				blue: {
					bg: "#dbe9fb",
					text: "#174a8b"
				},
				amber: {
					bg: "#fdeec2",
					text: "#6e4a00"
				},
				violet: {
					bg: "#e9e2fb",
					text: "#4b2f97"
				},
				green: {
					bg: "#d7f3df",
					text: "#145230"
				},
				red: {
					bg: "#fde3e0",
					text: "#8f1d12"
				},
				gray: {
					bg: "#e9ecee",
					text: "#47525a"
				}
			},
			dark: {
				blue: {
					bg: "#1b3454",
					text: "#a9cdfb"
				},
				amber: {
					bg: "#43350f",
					text: "#f6d47a"
				},
				violet: {
					bg: "#352a59",
					text: "#cdbdf9"
				},
				green: {
					bg: "#173d28",
					text: "#9be0b4"
				},
				red: {
					bg: "#4a1f1b",
					text: "#ffb3ab"
				},
				gray: {
					bg: "#2b363c",
					text: "#c2ccd2"
				}
			}
		}
	},
	defaultView: "table",
	leads: {
		sheetTab: "פניות",
		labels: {
			one: "ליד",
			many: "לידים",
			add: "ליד חדש"
		},
		fields: [
			{
				key: "name",
				label: "שם",
				type: "text",
				required: true,
				onCard: true,
				width: 180,
				section: "contact"
			},
			{
				key: "status",
				label: "סטטוס",
				type: "select",
				required: true,
				default: "new",
				onCard: true,
				width: 140,
				options: [
					{
						value: "new",
						label: "חדש",
						tone: "green",
						stage: "open",
						synonyms: [
							"חדשים",
							"לא נענה",
							"לא נענו",
							"לא טופל",
							"לא טופלו"
						]
					},
					{
						value: "contacted",
						label: "חזרתי אליו",
						tone: "amber",
						stage: "open",
						synonyms: ["יצרנו קשר", "דיברנו"]
					},
					{
						value: "scheduled",
						label: "נקבע",
						tone: "blue",
						stage: "won",
						synonyms: ["נסגר", "סגרנו"]
					},
					{
						value: "lost",
						label: "לא רלוונטי",
						tone: "gray",
						stage: "lost",
						synonyms: ["אבוד", "ירד"]
					}
				]
			},
			{
				key: "phone",
				label: "טלפון",
				type: "phone",
				onCard: true,
				width: 175,
				section: "contact",
				synonyms: [
					"נייד",
					"מספר",
					"פלאפון"
				]
			},
			{
				key: "topic",
				label: "נושא",
				type: "select",
				onCard: true,
				width: 200,
				section: "request",
				synonyms: ["סדנה"],
				options: [
					{
						value: "general",
						label: "כללי"
					},
					{
						value: "family",
						label: "סדנה זוגית או משפחתית",
						synonyms: [
							"סדנה זוגית",
							"סדנה משפחתית",
							"זוגית",
							"משפחתית"
						]
					},
					{
						value: "group",
						label: "יום גיבוש או קבוצה",
						synonyms: ["גיבוש", "יום גיבוש"]
					},
					{
						value: "course",
						label: "קורס נפחות בסיסי",
						synonyms: ["קורס", "קורס נפחות"]
					},
					{
						value: "lecture",
						label: "הרצאה והדגמה לקבוצה",
						synonyms: ["הרצאה", "הדגמה"]
					},
					{
						value: "custom",
						label: "עבודה בהזמנה אישית",
						synonyms: ["הזמנה אישית", "עבודה בהזמנה"]
					},
					{
						value: "other",
						label: "משהו אחר",
						synonyms: ["אחר"]
					}
				]
			},
			{
				key: "message",
				label: "הודעה",
				type: "textarea",
				width: 260,
				section: "request"
			},
			{
				key: "notes",
				label: "מה ענה / הערות",
				type: "textarea",
				onCard: true,
				width: 280,
				synonyms: ["הערות"]
			},
			{
				key: "email",
				label: "אימייל",
				type: "email",
				inTable: false,
				width: 220,
				section: "contact",
				synonyms: ["מייל", "דוא\"ל"]
			},
			{
				key: "page",
				label: "עמוד",
				type: "text",
				default: "הוזן ידנית",
				width: 170,
				section: "source",
				readOnly: true,
				synonyms: ["מקור"]
			}
		],
		defaultSort: {
			field: "created_at",
			dir: "desc"
		},
		presets: leadPresets()
	},
	customers: null,
	contactedStatus: "contacted",
	kpis: [
		{
			id: "total_leads",
			label: "כל הלידים",
			entity: "leads",
			metric: "count",
			where: []
		},
		{
			id: "new_leads",
			label: "לידים חדשים",
			entity: "leads",
			metric: "count",
			where: [{
				field: "status",
				op: "is",
				value: "new"
			}],
			tone: "green"
		},
		{
			id: "scheduled_leads",
			label: "נקבעו",
			entity: "leads",
			metric: "count",
			where: [{
				field: "status",
				op: "is",
				value: "scheduled"
			}]
		}
	],
	insights: {
		breakdowns: ["topic"],
		quotes: {
			status: "contacted",
			label: "חזרתי אליהם"
		}
	},
	whatsappTemplates: [
		{
			id: "workshop",
			label: "סדנת נפחות",
			entity: "leads",
			where: [{
				field: "topic",
				op: "anyOf",
				value: [
					"family",
					"group",
					"סדנת נפחות"
				]
			}],
			text: "",
			private: true
		},
		{
			id: "course",
			label: "קורס נפחות",
			entity: "leads",
			where: [{
				field: "topic",
				op: "anyOf",
				value: ["course", "קורס נפחות"]
			}],
			text: "היי, אצור איתך קשר לגבי קורס הנפחות"
		},
		{
			id: "first_reply",
			label: "תגובה ראשונה",
			entity: "leads",
			text: "היי {name}, כאן אמנון מ{brand}. קיבלתי את הפנייה שלך ואשמח לעזור. מתי נוח לדבר?"
		}
	],
	sync: {
		endpoint: "/api/crm",
		debounceMs: 600,
		pollMs: 3e4,
		maxBatch: 50,
		retries: 2
	},
	assistant: {
		enabled: true,
		examples: [
			"תראה לי לידים מהשבוע האחרון שלא נענו",
			"תסמן את יוסי כהן כחזרתי אליו",
			"תעדכן את הטלפון של שרה לוי ל-050-0000009"
		],
		llm: null
	},
	demo: {
		leads: [],
		customers: []
	}
});
// src/config/sheet-schema.ts
const entity = (e) => ({
	tab: e.sheetTab,
	fields: e.fields.map((f) => ({
		key: f.key,
		label: f.label,
		type: f.type,
		...(f.type === "select" || f.type === "order") && { options: f.options.map((o) => [o.value, o.label]) },
		...f.totalField && { totalField: f.totalField },
		...f.paidTo && { paidTo: f.paidTo },
		...f.required && { required: true },
		...f.default !== void 0 && { default: f.default }
	}))
});
/** FNV-1a: short and stable. It only detects change, it is not a security feature. */
function hash(text) {
	let h = 0x811c9dc5;
	for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
	return (h >>> 0).toString(16).padStart(8, "0");
}
function toSheetSchema(config) {
	const entities = {
		leads: entity(config.leads),
		...config.entities.includes("customers") && { customers: entity(config.customers) }
	};
	return {
		hash: hash(JSON.stringify(entities)),
		entities
	};
}
// server/copy.ts
const KEY = "list";
const DAY_MS = 864e5;
const KEEP_SECONDS$1 = 2592e3;
/** Changes whenever a row is added, edited or deleted. */
function markOf(state) {
	return [state.leads, state.customers].map((list) => list ?? []).map((list) => `${list.length}:${list.reduce((last, r) => r.updated_at > last ? r.updated_at : last, "")}`).join("|");
}
/** The kept list as JSON text, or null when there is none for these columns. */
async function readCopy(store, schema) {
	try {
		const { value, metadata } = await store?.getWithMetadata(KEY, "text") ?? {
			value: null,
			metadata: null
		};
		return metadata?.schema === schema ? value : null;
	} catch {
		return null;
	}
}
/** Writes only what is new: the free plan has 1,000 writes a day for all sites together. */
async function keepCopy(store, state, text) {
	if (!store || !state.ok) return;
	try {
		const info = {
			schema: String(state.schemaHash),
			mark: markOf(state),
			at: Date.now()
		};
		const { metadata } = await store.getWithMetadata(KEY, "text");
		if (metadata?.dropped && !(Date.parse(String(state.serverTime)) > metadata.dropped)) return;
		if (metadata?.schema === info.schema && metadata.mark === info.mark && info.at - metadata.at < DAY_MS) return;
		await store.put(KEY, text, {
			expirationTtl: KEEP_SECONDS$1,
			metadata: info
		});
	} catch (error) {
		console.error("copy not kept", error);
	}
}
/** After a deletion: a deleted person must not stay in the copy. The next full reading writes a new one. */
async function dropCopy(store) {
	const at = Date.now();
	try {
		await store?.put(KEY, "", {
			expirationTtl: KEEP_SECONDS$1,
			metadata: {
				schema: "",
				mark: "",
				at,
				dropped: at
			}
		});
	} catch (error) {
		console.error("copy not deleted", error);
	}
}
// server/env.ts
const json = (status, body, headers = {}) => jsonText(status, JSON.stringify(body), headers);
/** For a body that is JSON text already. */
const jsonText = (status, text, headers = {}) => new Response(text, {
	status,
	headers: {
		"Content-Type": "application/json; charset=utf-8",
		"Cache-Control": "no-store",
		"X-Robots-Tag": "noindex, nofollow",
		"X-Content-Type-Options": "nosniff",
		...headers
	}
});
/** Calls the Apps Script. Never throws: a network problem comes back as a retryable error. */
async function sheet(env, action, body = {}, timeoutMs = 6e4) {
	if (!env.SHEET_URL || !env.SHEET_TOKEN) return {
		ok: false,
		error: "not-configured"
	};
	try {
		return await (await fetch(env.SHEET_URL, {
			method: "POST",
			headers: { "Content-Type": "text/plain;charset=utf-8" },
			body: JSON.stringify({
				...body,
				action,
				token: env.SHEET_TOKEN
			}),
			signal: AbortSignal.timeout(timeoutMs)
		})).json();
	} catch {
		return {
			ok: false,
			error: "sheet-unreachable",
			retryable: true
		};
	}
}
// server/session.ts
const DAYS = 365;
const encoder$1 = new TextEncoder();
const base64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
function users(env) {
	if (env.DASHBOARD_USERS) try {
		return JSON.parse(env.DASHBOARD_USERS);
	} catch {
		return {};
	}
	return env.DASHBOARD_PASSWORD ? { "": env.DASHBOARD_PASSWORD } : {};
}
const hmac = async (key, text) => crypto.subtle.sign("HMAC", await crypto.subtle.importKey("raw", key, {
	name: "HMAC",
	hash: "SHA-256"
}, false, ["sign"]), encoder$1.encode(text));
async function sign(env, text) {
	const secret = await crypto.subtle.digest("SHA-256", encoder$1.encode(JSON.stringify([users(env), env.SHEET_TOKEN ?? ""])));
	return base64url(await hmac(secret, text));
}
/** Compares without revealing, through timing, how much of the text was right. */
async function same(a, b) {
	const key = crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(32));
	const [x, y] = await Promise.all([hmac(key, a), hmac(key, b)]);
	const [u, v] = [new Uint8Array(x), new Uint8Array(y)];
	return u.reduce((diff, byte, i) => diff | byte ^ v[i], 0) === 0;
}
/** The name that goes with a password, or null when it is wrong. */
async function checkPassword(env, password) {
	let found = null;
	for (const [name, expected] of Object.entries(users(env))) if (expected && await same(password, expected)) found = name;
	return found;
}
const cookieName = (slug) => `${slug}_crm`;
async function sessionCookie(env, slug, user) {
	const flags = "Path=/api/crm; HttpOnly; Secure; SameSite=Strict";
	if (user === null) return `${cookieName(slug)}=; ${flags}; Max-Age=0`;
	const body = `${Date.now() + DAYS * 864e5}.${base64url(encoder$1.encode(user))}`;
	return `${cookieName(slug)}=${body}.${await sign(env, body)}; ${flags}; Max-Age=${DAYS * 86400}`;
}
/** Name of the signed-in user ('' with a shared password), or null. */
async function signedInUser(request, env, slug) {
	const [expires, name, signature] = ((request.headers.get("cookie") ?? "").split(/;\s*/).find((c) => c.startsWith(cookieName(slug) + "="))?.slice(slug.length + 5) ?? "").split(".");
	if (!expires || name === void 0 || !signature || !(Number(expires) > Date.now())) return null;
	if (!await same(signature, await sign(env, `${expires}.${name}`))) return null;
	return new TextDecoder().decode(Uint8Array.from(atob(name.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)));
}
// server/devices.ts
/**
* Which devices may read a lead's name. An address is kept in the sheet with a mark after it, signed with the dashboard's password:
* after the password changes, the marks from before it are wrong, and those devices get a notification without any name.
* A device that is signed in answers it by registering again (build/sw.js); one that isn't stops by itself.
*/
const MARK$1 = "#crm=";
/** The address itself, as the browser knows it. */
const bare = (endpoint) => endpoint.split("#")[0];
/** The browsers' own notification services. Any other address could be a listener that someone set up. */
const SERVICES = /(^|\.)(fcm\.googleapis\.com|android\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;
function isDevice(endpoint) {
	const url = typeof endpoint === "string" ? URL.parse(endpoint) : null;
	return url?.protocol === "https:" && !url.port && SERVICES.test(url.hostname);
}
/** The sites' own forms call the token by its older name. */
const marked = async (env, endpoint) => `${bare(endpoint)}${MARK$1}${(await sign({
	...env,
	SHEET_TOKEN: env.SHEET_TOKEN ?? env.SHEET_WEBHOOK_TOKEN
}, `device:${bare(endpoint)}`)).slice(0, 27)}`;
/** Every device once, and whether it registered with today's password. */
async function devices(env, list) {
	const found = /* @__PURE__ */ new Map();
	for (const s of Array.isArray(list) ? list : []) {
		if (!s?.endpoint || !s.keys) continue;
		const trusted = s.endpoint === await marked(env, s.endpoint);
		if (trusted || !found.has(bare(s.endpoint))) found.set(bare(s.endpoint), {
			...s,
			trusted
		});
	}
	return [...found.values()];
}
/** Forgets a device under every mark it had, except `but`. */
async function forget(env, endpoint, but = "") {
	const { subscriptions } = await sheet(env, "pushList");
	const same = (subscriptions ?? []).filter((s) => bare(s.endpoint) === bare(endpoint) && s.endpoint !== but);
	await Promise.all(same.map((s) => sheet(env, "pushUnsubscribe", { endpoint: s.endpoint })));
}
const withMark = async (env, s) => ({
	...s,
	endpoint: await marked(env, s.endpoint)
});
// src/data/formula.ts
/**
* Text that a spreadsheet would run instead of showing: it starts with = + - or @, maybe after a space.
* Phones and plain numbers are safe as they are. Code.gs guards what is written to the sheet's own columns.
*/
const RISKY = /^\s*[=@+\-]/;
const NUMBER = /^\s*[+-]?[\d\s().,-]*$/;
const isRisky = (text) => RISKY.test(text) && !NUMBER.test(text) || /^[\t\r]/.test(text);
/** For tabs whose cells hold plain text, where a ' could show: an invisible direction mark comes first. */
const MARK = "‎";
const markText = (text) => isRisky(text) ? MARK + text : text;
const unmarkText = (text) => text.startsWith(MARK) && isRisky(text.slice(1)) ? text.slice(1) : text;
// server/health.ts
/**
* { action: 'health' }, for the guard (guard/Guard.gs): do the form's and the dashboard's connections to the sheet answer?
* Anyone may ask, so the reply is only yes or no, and the sheet is asked at most once a minute by each server instance.
*/
const KEEP_MS = 6e4;
/** The connection answered, only the question didn't fit: columns that the next sign-in prepares, or a form's script that is older than the CRM. */
const ANSWERED = [
	"schema-missing",
	"schema-mismatch",
	"bad-action"
];
const works = (reply) => reply.ok || ANSWERED.includes(String(reply.error));
const kept = /* @__PURE__ */ new Map();
async function ask(env) {
	const question = (to) => sheet(to, "changes", { since: (/* @__PURE__ */ new Date()).toISOString() }, 25e3).then(works);
	const own = env.SHEET_WEBHOOK_URL && env.SHEET_WEBHOOK_URL !== env.SHEET_URL ? env.SHEET_WEBHOOK_URL : null;
	const crm = question(env);
	const [ofSheet, ofForm] = await Promise.all([crm, own ? question({
		...env,
		SHEET_URL: own
	}) : crm]);
	return {
		sheet: ofSheet,
		form: ofForm
	};
}
function health(env) {
	const key = `${env.SHEET_URL} ${env.SHEET_WEBHOOK_URL}`;
	const last = kept.get(key);
	if (last && last.until > Date.now()) return last.health;
	const now = {
		until: Date.now() + KEEP_MS,
		health: ask(env)
	};
	kept.set(key, now);
	return now.health;
}
// server/limit.ts
/** After 10 wrong passwords from one address, sign-in from it is refused for 15 minutes, also with the right one. Whoever is signed in is not affected. */
const SIGN_IN = {
	name: "tries",
	most: 10,
	windowMs: 9e5
};
const counts = /* @__PURE__ */ new Map();
/** The address, unreadable. One home or phone gets a whole /64 of IPv6 addresses, so those count as one. */
async function keyOf$1(limit, address, env) {
	const home = address.includes(":") ? groups(address).slice(0, 4).join(":") : address;
	return `${limit.name}:${await sign(env, `${limit.name}:${home}`)}`;
}
function groups(ip) {
	const [start = "", end] = ip.split("::");
	const first = start.split(":").filter(Boolean);
	const last = (end ?? "").split(":").filter(Boolean);
	return [
		...first,
		...Array(Math.max(0, 8 - first.length - last.length)).fill("0"),
		...last
	];
}
/** Counts first and answers after, so that many at once are counted too. */
async function count(limit, address, env) {
	const key = await keyOf$1(limit, address, env);
	const now = Date.now();
	for (const [k, c] of counts) if (c.until <= now) counts.delete(k);
	const mine = counts.get(key) ?? {
		count: 0,
		until: now + limit.windowMs
	};
	counts.set(key, mine);
	mine.count += 1;
	let refused = mine.count > limit.most;
	if (!refused) try {
		refused = !!(await env.CRM_COPY?.getWithMetadata(key, "text"))?.value;
	} catch {}
	return {
		key,
		mine,
		refused
	};
}
/** From now on every instance refuses, for one more window. Written once. */
async function refuseEverywhere(limit, key, mine, env) {
	if (mine.kept) return;
	mine.kept = true;
	mine.until = Date.now() + limit.windowMs;
	try {
		await env.CRM_COPY?.put(key, "1", { expirationTtl: limit.windowMs / 1e3 });
	} catch (error) {
		console.error("refusal not kept", error);
	}
}
async function startTry(request, env) {
	const { key, mine, refused } = await count(SIGN_IN, request.headers.get("cf-connecting-ip") ?? "", env);
	return {
		refused,
		right: () => {
			counts.delete(key);
		},
		wrong: async () => {
			if (mine.count >= SIGN_IN.most) await refuseEverywhere(SIGN_IN, key, mine, env);
		}
	};
}
// src/data/types.ts
/** The id of the lead of a trial notification. The server names it in the notification, and a tap brings it to the list. */
const TEST_ID = "test-lead";
/** Stands where a lead's id does in the daily reminder: a tap on it opens the weekly tasks. */
const TASKS_ID = "weekly-tasks";
/** The tag of the notification that shows that turning them on worked. */
const TURNED_ON = "turned-on";
// server/messages.ts
/**
* The words of the ready-made WhatsApp messages, as people saved them in the dashboard. Each has a key of its own in the site's KV, `message:<id>`,
* with the plain text as its value and no expiry. They are given only to someone who signed in, so a text that must not be in the public files is kept only here.
*/
const keyOf = (id) => `message:${id}`;
/** Null: this site has nowhere to keep them. */
async function readMessages(env, config) {
	if (!env.CRM_COPY) return null;
	try {
		const found = await Promise.all(config.whatsappTemplates.map(async ({ id }) => {
			const { value, metadata } = await env.CRM_COPY.getWithMetadata(keyOf(id), "text");
			return value === null ? [] : [[id, {
				text: value,
				at: metadata?.at ?? 0
			}]];
		}));
		return Object.fromEntries(found.flat());
	} catch (error) {
		console.error("messages not read", error);
		return null;
	}
}
/** An empty text goes back to the config's own words. */
async function saveMessage(env, config, id, text) {
	if (!env.CRM_COPY || typeof text !== "string" || text.length > 3e3 || !config.whatsappTemplates.some((t) => t.id === id)) return null;
	const saved = {
		text: text.trim(),
		at: Date.now()
	};
	await env.CRM_COPY.put(keyOf(String(id)), saved.text, { metadata: { at: saved.at } });
	return saved;
}
// server/push.ts
/**
* Phone notifications with Web Crypto only: VAPID (RFC 8292) and aes128gcm encryption (RFC 8291).
* Subscriptions are kept by the Apps Script.
*/
const encoder = new TextEncoder();
const text = (s) => encoder.encode(s);
const encode$1 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const decode = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const join = (...parts) => {
	const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
	let at = 0;
	for (const p of parts) {
		out.set(p, at);
		at += p.length;
	}
	return out;
};
async function authorization(env, endpoint, siteUrl) {
	const pub = decode(env.VAPID_PUBLIC_KEY);
	const key = await crypto.subtle.importKey("jwk", {
		kty: "EC",
		crv: "P-256",
		d: env.VAPID_PRIVATE_KEY,
		x: encode$1(pub.slice(1, 33)),
		y: encode$1(pub.slice(33, 65)),
		ext: true
	}, {
		name: "ECDSA",
		namedCurve: "P-256"
	}, false, ["sign"]);
	const claims = {
		aud: new URL(endpoint).origin,
		exp: Math.floor(Date.now() / 1e3) + 43200,
		sub: siteUrl
	};
	const body = `${encode$1(text("{\"typ\":\"JWT\",\"alg\":\"ES256\"}"))}.${encode$1(text(JSON.stringify(claims)))}`;
	const signature = await crypto.subtle.sign({
		name: "ECDSA",
		hash: "SHA-256"
	}, key, text(body));
	return `vapid t=${body}.${encode$1(signature)}, k=${env.VAPID_PUBLIC_KEY}`;
}
const hkdf = async (salt, secret, info, bytes) => new Uint8Array(await crypto.subtle.deriveBits({
	name: "HKDF",
	hash: "SHA-256",
	salt,
	info
}, await crypto.subtle.importKey("raw", secret, "HKDF", false, ["deriveBits"]), bytes * 8));
async function encrypt(subscription, message) {
	const theirKey = decode(subscription.keys.p256dh);
	const ours = await crypto.subtle.generateKey({
		name: "ECDH",
		namedCurve: "P-256"
	}, true, ["deriveBits"]);
	const ourKey = new Uint8Array(await crypto.subtle.exportKey("raw", ours.publicKey));
	const peer = await crypto.subtle.importKey("raw", theirKey, {
		name: "ECDH",
		namedCurve: "P-256"
	}, false, []);
	const shared = new Uint8Array(await crypto.subtle.deriveBits({
		name: "ECDH",
		public: peer
	}, ours.privateKey, 256));
	const secret = await hkdf(decode(subscription.keys.auth), shared, join(text("WebPush: info\0"), theirKey, ourKey), 32);
	const salt = crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(16));
	const contentKey = await hkdf(salt, secret, text("Content-Encoding: aes128gcm\0"), 16);
	const nonce = await hkdf(salt, secret, text("Content-Encoding: nonce\0"), 12);
	const aes = await crypto.subtle.importKey("raw", contentKey, "AES-GCM", false, ["encrypt"]);
	const cipher = new Uint8Array(await crypto.subtle.encrypt({
		name: "AES-GCM",
		iv: nonce
	}, aes, join(text(message), new Uint8Array([2]))));
	const header = /* @__PURE__ */ new Uint8Array(21);
	header.set(salt, 0);
	new DataView(header.buffer).setUint32(16, 4096);
	header[20] = ourKey.length;
	return join(header, ourKey, cipher);
}
/** Sends to every device and forgets the ones that no longer exist. Only a device of today's password gets the text (devices.ts). Never throws. Returns how many were reached. */
async function notify(env, siteUrl, list, message) {
	if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) return 0;
	const { nameless: general = "ליד חדש", ...whole } = message;
	const full = JSON.stringify(whole);
	const nameless = JSON.stringify({
		title: general,
		body: "",
		tag: message.tag,
		lead: message.lead,
		renew: true
	});
	return (await Promise.all((await devices(env, list)).map(async (device) => {
		try {
			const { status } = await fetch(bare(device.endpoint), {
				method: "POST",
				headers: {
					Authorization: await authorization(env, device.endpoint, siteUrl),
					"Content-Encoding": "aes128gcm",
					"Content-Type": "application/octet-stream",
					TTL: "86400",
					Urgency: "high"
				},
				body: await encrypt(device, device.trusted ? full : nameless)
			});
			if (status === 404 || status === 410) await sheet(env, "pushUnsubscribe", { endpoint: device.endpoint });
			return status >= 200 && status < 300;
		} catch {
			return false;
		}
	}))).filter(Boolean).length;
}
// server/remind.ts
/** By device. The hours are written only when someone chooses one and the sent ones only by the clock, so neither undoes the other. */
const HOURS = "reminders";
const SENT = "reminded";
const ONE_FOR_ALL = "reminder";
const KEEP_SECONDS = 3456e4;
const LATE_MINUTES = 60;
const TRY_EVERY = 3;
const minutes = (at) => Number(at.slice(0, 2)) * 60 + Number(at.slice(3));
function clockIn(timeZone, now = /* @__PURE__ */ new Date()) {
	const [day, time] = new Intl.DateTimeFormat("sv-SE", {
		timeZone,
		dateStyle: "short",
		timeStyle: "short"
	}).format(now).split(" ");
	return {
		day,
		time
	};
}
const canRemind = (env, config) => !!(config.tasks && env.CRM_COPY && env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY);
const read = async (env, key) => JSON.parse((await env.CRM_COPY.getWithMetadata(key, "text")).value ?? "{}");
/** Cloudflare takes one write a second for the same key. */
async function write(env, key, value) {
	const put = () => env.CRM_COPY.put(key, JSON.stringify(value), { expirationTtl: KEEP_SECONDS });
	await put().catch(async () => {
		await new Promise((done) => setTimeout(done, 1200));
		await put();
	});
}
/** A device is known here by a fingerprint of its address, not by the address itself. */
async function idOf(endpoint) {
	const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(bare(endpoint)));
	return [...new Uint8Array(hash)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
}
/** The hour of this device, or '' when it has none. */
const readReminder = async (env, endpoint) => (await read(env, HOURS))[await idOf(endpoint)]?.at ?? "";
/** False when it is not an hour. One that has passed today starts tomorrow. */
async function setReminder(env, config, endpoint, at) {
	if (typeof at !== "string" || !/^(([01]\d|2[0-3]):[0-5]\d)?$/.test(at)) return false;
	const id = await idOf(endpoint);
	const { [id]: before, ...others } = await read(env, HOURS);
	const { day, time } = clockIn(config.locale.timeZone);
	const mine = before?.at === at ? before : {
		at,
		skip: at <= time ? day : ""
	};
	await write(env, HOURS, Object.fromEntries([...Object.entries(others), ...at ? [[id, mine]] : []].slice(-200)));
	return true;
}
/** The hour from before version 30 becomes the own hour of every device that got it. */
async function shareOldHour(env) {
	const { value } = await env.CRM_COPY.getWithMetadata(ONE_FOR_ALL, "text");
	if (!value) return;
	const { at, last } = JSON.parse(value);
	if (at) {
		const list = await sheet(env, "pushList");
		if (!list.ok) return;
		const theirs = await Promise.all((list.subscriptions ?? []).map(async (s) => [await idOf(s.endpoint), {
			at,
			skip: last
		}]));
		await write(env, HOURS, {
			...Object.fromEntries(theirs),
			...await read(env, HOURS)
		});
	}
	await env.CRM_COPY.delete(ONE_FOR_ALL);
}
const SHOWN = 4;
const clip = (text) => text.length > 90 ? `${text.slice(0, 89)}…` : text;
/** What the notification says, or null on a day with nothing left to do. */
function reminderText(tasks, day) {
	const left = tasks.filter((t) => t.due === day && !t.done);
	if (!left.length) return null;
	const lines = left.slice(0, left.length > SHOWN ? 3 : SHOWN).map((t) => clip(`${t.customer && t.customer !== "הכל" ? `${t.customer}: ` : ""}${t.text}`.replace(/\s+/g, " ")));
	if (left.length > SHOWN) lines.push(`ועוד ${left.length - SHOWN + 1}`);
	return {
		title: left.length === 1 ? "משימה אחת להיום" : `${left.length} משימות להיום`,
		body: lines.join("\n")
	};
}
let running = false;
async function remind(env, config, readTasks, now = /* @__PURE__ */ new Date()) {
	if (running || !canRemind(env, config)) return;
	running = true;
	try {
		await shareOldHour(env);
		const { day, time } = clockIn(config.locale.timeZone, now);
		const isDue = ({ at, skip }) => {
			const late = minutes(time) - minutes(at);
			return skip !== day && late >= 0 && late <= LATE_MINUTES && late % TRY_EVERY === 0;
		};
		const due = Object.entries(await read(env, HOURS)).filter(([, hour]) => isDue(hour));
		if (!due.length) return;
		const sent = Object.fromEntries(Object.entries(await read(env, SENT)).filter(([, when]) => when.startsWith(day)));
		const going = new Map(due.map(([id, { at }]) => [id, `${day} ${at}`]).filter(([id, when]) => sent[id] !== when));
		if (!going.size) return;
		await write(env, SENT, {
			...sent,
			...Object.fromEntries(going)
		});
		const tasks = await readTasks();
		const list = tasks && await sheet(env, "pushList");
		if (!list?.ok) return void await write(env, SENT, sent);
		const text = reminderText(tasks, day);
		if (!text) return;
		const all = list.subscriptions ?? [];
		const ids = await Promise.all(all.map((s) => idOf(s.endpoint)));
		await notify(env, config.brand.siteUrl, all.filter((_, i) => going.has(ids[i])), {
			...text,
			tag: TASKS_ID,
			lead: TASKS_ID,
			nameless: "יש משימות להיום"
		});
	} finally {
		running = false;
	}
}
// server/traffic.ts
const DAY = /^\d{4}-\d\d-\d\d$/;
const encode = (data) => btoa(String.fromCharCode(...typeof data === "string" ? new TextEncoder().encode(data) : new Uint8Array(data))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const hasTraffic = (env) => !!(env.GA4_PROPERTY_ID && env.GA4_SERVICE_ACCOUNT);
let token = null;
async function accessToken(account) {
	if (token && token.for === account.client_email && token.until > Date.now()) return token.value;
	const der = Uint8Array.from(atob(account.private_key.replace(/-----[^-]+-----|\s/g, "")), (c) => c.charCodeAt(0));
	const key = await crypto.subtle.importKey("pkcs8", der, {
		name: "RSASSA-PKCS1-v1_5",
		hash: "SHA-256"
	}, false, ["sign"]);
	const now = Math.floor(Date.now() / 1e3);
	const claims = {
		iss: account.client_email,
		scope: "https://www.googleapis.com/auth/analytics.readonly",
		aud: "https://oauth2.googleapis.com/token",
		iat: now,
		exp: now + 3600
	};
	const unsigned = `${encode("{\"alg\":\"RS256\",\"typ\":\"JWT\"}")}.${encode(JSON.stringify(claims))}`;
	const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned));
	const reply = await (await fetch("https://oauth2.googleapis.com/token", {
		method: "POST",
		headers: { "Content-Type": "application/x-www-form-urlencoded" },
		body: new URLSearchParams({
			grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
			assertion: `${unsigned}.${encode(signature)}`
		}).toString(),
		signal: AbortSignal.timeout(15e3)
	})).json();
	if (!reply.access_token) throw new Error("traffic-key");
	token = {
		value: reply.access_token,
		for: account.client_email,
		until: Date.now() + ((reply.expires_in ?? 3600) - 120) * 1e3
	};
	return token.value;
}
async function handleTraffic(env, body) {
	if (!hasTraffic(env)) return json(200, {
		ok: false,
		error: "not-configured"
	});
	const from = String(body.from ?? "");
	const to = String(body.to ?? "");
	if (!DAY.test(from) || !DAY.test(to) || from > to) return json(400, {
		ok: false,
		error: "invalid"
	});
	try {
		const report = (dimension, metric, limit) => ({
			dateRanges: [{
				startDate: from,
				endDate: to
			}],
			dimensions: [{ name: dimension }],
			metrics: [{ name: metric }],
			orderBys: [{
				metric: { metricName: metric },
				desc: true
			}],
			limit: String(limit)
		});
		let account;
		try {
			account = JSON.parse(env.GA4_SERVICE_ACCOUNT);
		} catch {
			throw new Error("traffic-key");
		}
		const response = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(env.GA4_PROPERTY_ID)}:batchRunReports`, {
			method: "POST",
			headers: {
				Authorization: `Bearer ${await accessToken(account)}`,
				"Content-Type": "application/json"
			},
			body: JSON.stringify({ requests: [
				report(from === to ? "dateHour" : "date", "sessions", 5e3),
				report("sessionDefaultChannelGroup", "sessions", 20),
				report("unifiedPagePathScreen", "screenPageViews", 8)
			] }),
			signal: AbortSignal.timeout(2e4)
		});
		if (response.status === 403) throw new Error("traffic-forbidden");
		if (!response.ok) {
			console.error("analytics", response.status, (await response.text()).slice(0, 500));
			throw new Error("traffic-failed");
		}
		const { reports } = await response.json();
		const [visits, channels, pages] = reports.map((r) => (r.rows ?? []).map((row) => [row.dimensionValues[0].value, Number(row.metricValues[0].value)]));
		return json(200, {
			ok: true,
			visits,
			channels,
			pages
		});
	} catch (error) {
		const code = error instanceof Error && error.message.startsWith("traffic-") ? error.message : "traffic-failed";
		return json(200, {
			ok: false,
			error: code
		});
	}
}
// server/crm.ts
/** What the dashboard may ask of the sheet. `submitLead` and `syncSchema` are not on the list on purpose. */
const FORWARDED = [
	"changes",
	"timeline",
	"mutate",
	"importRows"
];
const MAX_BODY = 5e6;
/** Reads the whole list. Prepares the tabs of a new sheet, or after the config's columns changed. */
async function readSheet(env, config) {
	const schema = toSheetSchema(config);
	const state = await sheet(env, "bootstrap");
	if (!(state.ok && state.schemaHash !== schema.hash) && state.error !== "schema-missing" && state.error !== "schema-mismatch") return state;
	const synced = await sheet(env, "syncSchema", { schema });
	return synced.ok ? sheet(env, "bootstrap") : synced;
}
const eachText = (list, change) => Array.isArray(list) ? list.map((t) => ({
	...t,
	...t?.text !== void 0 && { text: change(String(t.text)) },
	...t?.customer !== void 0 && { customer: change(String(t.customer)) }
})) : list;
const safeTasks = (ops) => eachText(ops, (text) => markText(text.trim()));
const plainTasks = (reply) => ({
	...reply,
	...reply.tasks !== void 0 && { tasks: eachText(reply.tasks, unmarkText) }
});
let preparing = false;
/** From the sign-in screen, before anyone signed in: gets the copy ready while the password is typed. Tells nothing about what is in it. */
async function prepare(env, config) {
	if (!env.CRM_COPY || preparing) return;
	preparing = true;
	try {
		if (await readCopy(env.CRM_COPY, toSheetSchema(config).hash) !== null) return;
		const state = await sheet(env, "bootstrap");
		const ready = state.error === "schema-missing" || state.ok && !state.schemaHash ? await readSheet(env, config) : state;
		if (ready.schemaHash === toSheetSchema(config).hash) await keepCopy(env.CRM_COPY, ready, JSON.stringify(ready));
	} finally {
		preparing = false;
	}
}
/** `waitUntil` lets work go on after the reply was sent. */
async function handleCrm(request, env, config, waitUntil) {
	if (request.method !== "POST") return json(405, {
		ok: false,
		error: "method"
	}, { Allow: "POST" });
	const origin = request.headers.get("origin");
	if (origin && origin !== new URL(request.url).origin) return json(403, {
		ok: false,
		error: "forbidden"
	});
	if (!Object.keys(users(env)).length) return json(503, {
		ok: false,
		error: "not-configured"
	});
	if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) return json(413, {
		ok: false,
		error: "too-large"
	});
	const raw = await request.text();
	if (raw.length > MAX_BODY) return json(413, {
		ok: false,
		error: "too-large"
	});
	let body;
	try {
		body = JSON.parse(raw) ?? {};
	} catch {
		return json(400, {
			ok: false,
			error: "bad-json"
		});
	}
	const { slug, siteUrl, name } = config.brand;
	const action = String(body.action ?? "");
	if (action === "login") {
		const attempt = await startTry(request, env);
		if (attempt.refused) return json(429, {
			ok: false,
			error: "too-many-tries"
		});
		const user = await checkPassword(env, String(body.password ?? "").slice(0, 200));
		if (user !== null) {
			attempt.right();
			return json(200, { ok: true }, { "Set-Cookie": await sessionCookie(env, slug, user) });
		}
		await attempt.wrong();
		await new Promise((done) => setTimeout(done, 1500));
		return json(401, {
			ok: false,
			error: "wrong-password"
		});
	}
	if (action === "prepare") {
		waitUntil(prepare(env, config));
		return json(200, { ok: true });
	}
	if (action === "remind") {
		await remind(env, config, async () => {
			const reply = await sheet(env, "tasks", {
				ops: [],
				actor: ""
			});
			return reply.ok ? plainTasks(reply).tasks ?? [] : null;
		});
		return json(200, { ok: true });
	}
	if (action === "health") return json(200, {
		ok: true,
		...await health(env)
	});
	if (action === "logout") return json(200, { ok: true }, { "Set-Cookie": await sessionCookie(env, slug, null) });
	const user = await signedInUser(request, env, slug);
	if (user === null) return json(401, {
		ok: false,
		error: "login"
	});
	if (action === "me") return json(200, { ok: true });
	/** The list with what this user's dashboard needs to know. Joined as text, because the list can be long. */
	const withUser = async (list) => jsonText(200, `${JSON.stringify({
		user,
		messages: await readMessages(env, config),
		pushKey: env.VAPID_PUBLIC_KEY ?? "",
		traffic: hasTraffic(env)
	}).slice(0, -1)},${list.slice(1)}`);
	if (action === "copy") {
		const copy = await readCopy(env.CRM_COPY, toSheetSchema(config).hash);
		return copy === null ? json(200, {
			ok: false,
			error: "no-copy"
		}) : withUser(copy);
	}
	if (action === "bootstrap") {
		const state = await readSheet(env, config);
		const text = JSON.stringify(state);
		waitUntil(keepCopy(env.CRM_COPY, state, text));
		return withUser(text);
	}
	if (action === "saveMessage") {
		const message = await saveMessage(env, config, body.id, body.text);
		return message ? json(200, {
			ok: true,
			message
		}) : json(400, {
			ok: false,
			error: "invalid"
		});
	}
	if (action === "traffic") return handleTraffic(env, body);
	if (action === "reminder") {
		if (!canRemind(env, config)) return json(200, {
			ok: true,
			can: false,
			at: ""
		});
		const device = isDevice(body.endpoint) ? body.endpoint : null;
		if (body.at === void 0) return json(200, {
			ok: true,
			can: true,
			at: device ? await readReminder(env, device) : ""
		});
		return device && await setReminder(env, config, device, body.at) ? json(200, {
			ok: true,
			can: true,
			at: body.at
		}) : json(400, {
			ok: false,
			error: "invalid"
		});
	}
	if (action === "pushTest") {
		const { subscriptions } = await sheet(env, "pushList");
		const sent = await notify(env, siteUrl, (subscriptions ?? []).filter((s) => bare(s.endpoint) === body.endpoint), body.asLead === true ? {
			title: "פנייה חדשה",
			body: "בדיקה",
			tag: TEST_ID,
			lead: TEST_ID
		} : {
			title: name,
			body: "ככה תיראה התראה על ליד חדש",
			tag: TURNED_ON
		});
		return json(200, {
			ok: true,
			sent
		});
	}
	if (action === "pushSubscribe") {
		const subscription = body.subscription;
		if (!isDevice(subscription?.endpoint)) return json(400, {
			ok: false,
			error: "invalid"
		});
		const known = await withMark(env, subscription);
		const saved = await sheet(env, action, { subscription: known });
		if (saved.ok) waitUntil(forget(env, known.endpoint, known.endpoint));
		return json(200, saved);
	}
	if (action === "pushUnsubscribe") {
		await forget(env, String(body.endpoint ?? ""));
		return json(200, { ok: true });
	}
	if (!FORWARDED.includes(action) && !(action === "tasks" && config.tasks)) return json(400, {
		ok: false,
		error: "unknown-action"
	});
	const asked = {
		...body,
		actor: user || config.brand.userName
	};
	if (action === "tasks") return json(200, plainTasks(await sheet(env, action, {
		...asked,
		ops: safeTasks(body.ops)
	})));
	const reply = await sheet(env, action, asked);
	if (action === "mutate" && Array.isArray(body.ops) && body.ops.some((op) => op?.type === "delete")) await dropCopy(env.CRM_COPY);
	return json(200, reply);
}
// clients/habarzelia/site-function.ts
/**
* /api/crm on Habarzelia's existing site: the same settings that its first dashboard uses. CRM_SHEET_URL is the address of the
* CRM's script deployment, a secret in Cloudflare because the site's repo is public; SHEET_WEBHOOK_URL stays the form's.
*/
const onRequest = ({ request, env, waitUntil }) => handleCrm(request, {
	...env,
	SHEET_TOKEN: env.SHEET_WEBHOOK_TOKEN,
	SHEET_URL: env.CRM_SHEET_URL
}, dashboard_config_default, waitUntil);
export { onRequest };
