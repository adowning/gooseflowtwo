import type { RouteRecordRaw } from "vue-router";
import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "@/stores/auth.store";
import BlackjackOverview from "@/views/blackjack/BlackjackOverview.vue";
import BlackjackTable from "@/views/blackjack/BlackjackTable.vue";
import BlackjackTables from "@/views/blackjack/BlackjackTables.vue";
import Battles from "../views/battles/Battles.vue";
import BattlesCreate from "../views/battles/BattlesCreate.vue";
import BattlesGame from "../views/battles/BattlesGame.vue";
import BattlesOverview from "../views/battles/BattlesOverview.vue";
import Cashier from "../views/Cashier.vue";
// import BundleSelection from '../views/transaction/BundleSelection.vue';
import Operators from "../views/Operators.vue";

const VITE_PUBLIC_PATH = import.meta.env.VITE_PUBLIC_PATH;

const routes: RouteRecordRaw[] = [
  {
    path: "/login",
    component: () => import("@/views/auth/LoginView.vue"),
    name: "Login",
    meta: {
      title: "登录",
    },
    // beforeEnter: requireCheckLogin,
  },
  {
    path: "/operators",
    component: Operators,
    name: "Operators",
    meta: {
      title: "Operators",
    },
  },
  {
    path: "/cashier",
    component: Cashier,
    name: "Cashier",
    meta: {
      title: "Cashiers",
    },
  },
  {
    path: "/battles",
    component: Battles,
    children: [
      {
        path: "",
        name: "BattlesOverview",
        component: BattlesOverview,
      },
      {
        path: "create",
        name: "BattlesCreate",
        meta: {
          auth: true,
        },
        component: BattlesCreate,
      },
      {
        path: ":gameId",
        name: "BattlesGame",
        component: BattlesGame,
      },
    ],
  },
  {
    path: "/blackjack",
    children: [
      {
        path: "",
        name: "BlackjackOverview",
        component: BlackjackOverview,
      },
      {
        path: "tables",
        name: "BlackjackTables",
        component: BlackjackTables,
      },
      {
        path: "table/:tableId",
        name: "BlackjackTable",
        component: BlackjackTable,
      },
    ],
  },

  {
    path: "/",
    redirect: "/home",
  },
  // {
  //   path: "/profile",
  //   name: "Profile",
  //   component: () => import("@/views/ProfileView.vue"), // A
  //   // props: false, // Passes route params as props to the component
  // },
  {
    // path: '/affiliate/:tab?',
    path: "/affiliate",

    component: () => import("../views/Affiliates.vue"),
    meta: { requiresAuth: true },
    // children: [
    //   {
    //     path: '',
    //     name: 'affiliate',
    //     component: () => import('../views/affiliate/index.vue')
    //   },
    //   {
    //     path: '/affiliate/dashboard',
    //     name: 'affiliate-dashboard',
    //     component: () => import('../views/affiliate/index.vue')
    //   },
    //   {
    //     path: '/affiliate/reward',
    //     name: 'affiliate-reward',
    //     component: () => import('../views/affiliate/RewardView.vue')
    //   },
    //   {
    //     path: '/affiliate/codes',
    //     name: 'affiliate-referral-codes-friends',
    //     component: () => import('../views/affiliate/ReferralCodesFriendsView.vue')
    //   }
    // ]
  },
  {
    path: "/profile",
    name: "Profile",
    component: () => import("@/views/ProfileView.vue"),
  },
  {
    path: "/tournaments",
    name: "TournamentList",
    component: () => import("@/views/TournamentsView.vue"), // A
    // props: false, // Passes route params as props to the component
  },
  {
    path: "/races",
    name: "Races",
    component: () => import("@/components/races/FunRizeRaces.vue"), // A
    // props: false, // Passes route params as props to the component
  },
  {
    path: "/battles",
    name: "Battles",
    component: () => import("@/views/battles/Battles.vue"), // A
    // props: false, // Passes route params as props to the component
  },
  {
    path: "/game/enter/:developer/:gameName/:version",
    name: "GameEnter",
    component: () => import("../views/GameView.vue"), // A
    props: true,
    // props: false, // Passes route params as props to the component
  },

  {
    path: "/home",
    component: () => import("@/views/HomeView.vue"),
    name: "Home",
    meta: {
      title: "Home",
      layout: {
        navBar: {
          showNavBar: false,
          showLeftArrow: false,
        },
        tabbar: {
          showTabbar: true,
          icon: "home-o",
        },
      },
    },
    // beforeEnter: requireAuth,
  },
  // {
  //   path: '/games/nolimit',
  //   name: 'Nolmiit',
  //   component: () => import('@/views/games/NoLimit.vue'),
  // },
];

/** 路由实例 */
export const router = createRouter({
  history: createWebHistory(VITE_PUBLIC_PATH),
  // VITE_ROUTER_HISTORY === 'hash'
  //   ? createWebHashHistory(VITE_PUBLIC_PATH)
  //   : createWebHistory(VITE_PUBLIC_PATH),
  routes: [...routes],
});
router.beforeEach(async (_to, _from, next) => {
  console.log("Router: beforeEach", _from.path, "->", _to.path);
  const authStore = useAuthStore();
  // Wait for auth initialization to complete before checking authentication
  // This is important for page refreshes where the token needs to be validated
  if (!authStore.initialAuthCheckComplete) {
    console.log("Router: Waiting for auth initialization...");
    await authStore.initializeAuth();
  }

  if (!authStore.isAuthenticated && _to.path !== "/login") {
    next("/login");
  }
  if (_to.path === "/login" && authStore.isAuthenticated) {
    next("/home");
  }

  next();
});

router.afterEach(() => {
  // const globalStore = useGlobalStore()
  // globalStore.finishLoading()
});
