import {
	BookOpen,
	Building2,
	Calculator,
	CalendarCheck,
	Compass,
	Footprints,
	HelpCircle,
	Home,
	Image as ImageIcon,
	Info,
	LayoutDashboard,
	Map,
	MapPin,
	MessageCircle,
	Navigation2,
	PlusCircle,
	Settings,
	ShoppingBag,
	Store,
	TrendingUp,
	Users,
} from "lucide-react";
import "server-only";

export const iconMap = {
	Map,
	BookOpen,
	Building2,
	Calculator,
	ImageIcon,
	Footprints,
	HelpCircle,
	Home,
	Settings,
	LayoutDashboard,
	CalendarCheck,
	Navigation2,
	PlusCircle,
	ShoppingBag,
	Store,
	TrendingUp,
	Compass,
	MessageCircle,
	MapPin,
	Users,
	Info,
} as const;

export type NavIconName = keyof typeof iconMap;

export type NavItem = {
	title: string;
	href: string;
	icon: NavIconName;
	children?: NavItem[];
	role?: PossibleAuthRole;
	needsLogin?: boolean;
	exact?: boolean;
};

export const navMenus: NavItem[] = [
	{
		title: "Home",
		href: "/",
		icon: "Home",
		exact: true,
	},
	{
		title: "Properties",
		href: "/properties",
		icon: "Building2",
	},
	{
		title: "Mortgage",
		href: "/mortgage",
		icon: "Calculator",
	},
	{
		title: "Blog",
		href: "/blog",
		icon: "BookOpen",
	},
	{
		title: "List Property",
		href: "/properties/new",
		icon: "PlusCircle",
		needsLogin: true,
	},
	{
		title: "Dashboard",
		href: "/dashboard",
		icon: "LayoutDashboard",
		needsLogin: true,
		children: [
			{
				title: "Buyer",
				href: "/dashboard/buyer",
				icon: "ShoppingBag",
			},
			{
				title: "Seller",
				href: "/dashboard/seller",
				icon: "Store",
			},
		],
	},
];

export const adminMenu: NavItem = {
	title: "Admin",
	href: "/admin",
	icon: "Settings",
	children: [
		{
			title: "Admin",
			href: "/admin",
			icon: "LayoutDashboard",
		},
	],
};
