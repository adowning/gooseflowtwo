// import { defineStore } from 'pinia'
// import { computed, ref } from 'vue'

// // Interfaces based on legacy usage patterns
// export interface BattleGame {
//   _id: string
//   state?: string
//   options?: {
//     private?: boolean
//   }
//   boxes?: any[]
//   [key: string]: any
// }

// export interface BattleBox {
//   _id: string
//   [key: string]: any
// }

// export interface BattleHistory extends BattleGame { }

// export interface SocketResponse {
//   success: boolean
//   error?: string
//   game?: BattleGame
// }

// export interface BattlesFilterState {
//   sortGames: 'date' | string
//   sortCases: 'highest' | string
//   search: string
//   price: string
//   mode: string
//   type: string
//   level: number
//   funding: number
//   private: boolean
//   affiliate: boolean
//   cursed: boolean
//   terminal: boolean
// }

// export const useBattlesStore = defineStore('battles', () => {

//   // State
//   const battlesFilterSortGames = ref<'date' | string>('date')
//   const battlesFilterSortCases = ref<'highest' | string>('highest')
//   const battlesFilterSearch = ref<string>('')
//   const battlesFilterPrice = ref<string>('ALL')
//   const battlesFilterMode = ref<string>('1v1')
//   const battlesFilterType = ref<string>('standard')
//   const battlesFilterLevel = ref<number>(0)
//   const battlesFilterFunding = ref<number>(0)
//   const battlesFilterPrivate = ref<boolean>(false)
//   const battlesFilterAffiliate = ref<boolean>(false)
//   const battlesFilterCursed = ref<boolean>(false)
//   const battlesFilterTerminal = ref<boolean>(false)
//   const battlesBoxes = ref<BattleBox[]>([])
//   const battlesGames = ref<BattleGame[]>([])
//   const battlesHistory = ref<BattleHistory[]>([])
//   const battlesSelected = ref<BattleBox[]>([])
//   const battlesGameData = ref<{
//     game: BattleGame | null
//     loading: boolean
//   }>({
//     game: null,
//     loading: false
//   })

//   // Getters (computed properties)
//   const getBattlesFilterSortGames = computed(() => battlesFilterSortGames.value)
//   const getBattlesFilterSortCases = computed(() => battlesFilterSortCases.value)
//   const getBattlesFilterSearch = computed(() => battlesFilterSearch.value)
//   const getBattlesFilterPrice = computed(() => battlesFilterPrice.value)
//   const getBattlesFilterMode = computed(() => battlesFilterMode.value)
//   const getBattlesFilterType = computed(() => battlesFilterType.value)
//   const getBattlesFilterLevel = computed(() => battlesFilterLevel.value)
//   const getBattlesFilterFunding = computed(() => battlesFilterFunding.value)
//   const getBattlesFilterPrivate = computed(() => battlesFilterPrivate.value)
//   const getBattlesFilterAffiliate = computed(() => battlesFilterAffiliate.value)
//   const getBattlesFilterCursed = computed(() => battlesFilterCursed.value)
//   const getBattlesFilterTerminal = computed(() => battlesFilterTerminal.value)
//   const getBattlesBoxes = computed(() => battlesBoxes.value)
//   const getBattlesGames = computed(() => battlesGames.value)
//   const getBattlesHistory = computed(() => battlesHistory.value)
//   const getBattlesSelected = computed(() => battlesSelected.value)
//   const getBattlesGameData = computed(() => battlesGameData.value)

//   // Actions
//   function setFilterSortGames(value: string) {
//     battlesFilterSortGames.value = value
//   }

//   function setFilterSortCases(value: string) {
//     battlesFilterSortCases.value = value
//   }

//   function setFilterSearch(value: string) {
//     battlesFilterSearch.value = value
//   }

//   function setFilterPrice(value: string) {
//     battlesFilterPrice.value = value
//   }

//   function setFilterMode(value: string) {
//     battlesFilterMode.value = value
//   }

//   function setFilterType(value: string) {
//     battlesFilterType.value = value
//   }

//   function setFilterLevel(value: number) {
//     battlesFilterLevel.value = value
//   }

//   function setFilterFunding(value: number) {
//     battlesFilterFunding.value = value
//   }

//   function setFilterPrivate(value: boolean) {
//     battlesFilterPrivate.value = value
//   }

//   function setFilterAffiliate(value: boolean) {
//     battlesFilterAffiliate.value = value
//   }

//   function setFilterCursed(value: boolean) {
//     battlesFilterCursed.value = value
//   }

//   function setFilterTerminal(value: boolean) {
//     battlesFilterTerminal.value = value
//   }

//   function setBoxes(boxes: BattleBox[]) {
//     battlesBoxes.value = boxes
//   }

//   function setGames(games: BattleGame[]) {
//     battlesGames.value = games
//   }

//   function addGame(game: BattleGame) {
//     battlesGames.value.push(game)
//   }

//   function updateGame(game: BattleGame) {
//     const index = battlesGames.value.findIndex((element) => element._id === game._id)
//     if (index !== -1) {
//       battlesGames.value.splice(index, 1, game)
//     }
//   }

//   function removeGame(game: BattleGame) {
//     const index = battlesGames.value.findIndex((element) => element._id === game._id)
//     if (index !== -1) {
//       battlesGames.value.splice(index, 1)
//     }
//   }

//   function setHistory(history: BattleHistory[]) {
//     battlesHistory.value = history
//   }

//   function addHistory(game: BattleHistory) {
//     battlesHistory.value.unshift(game)
//   }

//   function removeLastHistory() {
//     battlesHistory.value.pop()
//   }

//   function addSelected(box: BattleBox) {
//     battlesSelected.value.push(box)
//   }

//   function removeSelected(index: number) {
//     if (index >= 0 && index < battlesSelected.value.length) {
//       battlesSelected.value.splice(index, 1)
//     }
//   }

//   function emptySelected() {
//     battlesSelected.value = []
//   }

//   function setGameDataGame(game: BattleGame | null) {
//     battlesGameData.value.game = game
//   }

//   function setGameDataLoading(status: boolean) {
//     battlesGameData.value.loading = status
//   }

//   function resetFilter() {
//     battlesFilterMode.value = '1v1'
//     battlesFilterType.value = 'standard'
//     battlesFilterLevel.value = 0
//     battlesFilterFunding.value = 0
//     battlesFilterPrivate.value = false
//     battlesFilterAffiliate.value = false
//     battlesFilterCursed.value = false
//     battlesFilterTerminal.value = false
//     emptySelected()
//   }

//   // Socket Actions
//   function socketInit(data: { boxes: BattleBox[]; history: BattleHistory[]; games: BattleGame[] }) {
//     setBoxes(data.boxes)
//     setHistory(data.history)
//     setGames(data.games)
//   }

//   function socketGame(data: { game: BattleGame }) {
//     const game = data.game

//     if (game.options?.private === false) {
//       if (game.state !== 'completed') {
//         if (battlesGames.value.some((element) => element._id === game._id)) {
//           updateGame(game)
//         } else {
//           addGame(game)
//         }
//       } else {
//         removeGame(game)
//         addHistory(game)
//         if (battlesHistory.value.length > 4) {
//           removeLastHistory()
//         }
//       }
//     }

//     if (battlesGameData.value.game !== null && battlesGameData.value.game._id === game._id) {
//       setGameDataGame({ ...game, boxes: battlesGameData.value.game.boxes || [] })
//     }
//   }

//   // These socket actions reference other stores that should be imported
//   // For now, I'll add TODO comments to indicate where store integration is needed

//   return {
//     // State
//     battlesFilterSortGames,
//     battlesFilterSortCases,
//     battlesFilterSearch,
//     battlesFilterPrice,
//     battlesFilterMode,
//     battlesFilterType,
//     battlesFilterLevel,
//     battlesFilterFunding,
//     battlesFilterPrivate,
//     battlesFilterAffiliate,
//     battlesFilterCursed,
//     battlesFilterTerminal,
//     battlesBoxes,
//     battlesGames,
//     battlesHistory,
//     battlesSelected,
//     battlesGameData,

//     // Getters
//     getBattlesFilterSortGames,
//     getBattlesFilterSortCases,
//     getBattlesFilterSearch,
//     getBattlesFilterPrice,
//     getBattlesFilterMode,
//     getBattlesFilterType,
//     getBattlesFilterLevel,
//     getBattlesFilterFunding,
//     getBattlesFilterPrivate,
//     getBattlesFilterAffiliate,
//     getBattlesFilterCursed,
//     getBattlesFilterTerminal,
//     getBattlesBoxes,
//     getBattlesGames,
//     getBattlesHistory,
//     getBattlesSelected,
//     getBattlesGameData,

//     // Actions
//     setFilterSortGames,
//     setFilterSortCases,
//     setFilterSearch,
//     setFilterPrice,
//     setFilterMode,
//     setFilterType,
//     setFilterLevel,
//     setFilterFunding,
//     setFilterPrivate,
//     setFilterAffiliate,
//     setFilterCursed,
//     setFilterTerminal,
//     setBoxes,
//     setGames,
//     addGame,
//     updateGame,
//     removeGame,
//     setHistory,
//     addHistory,
//     removeLastHistory,
//     addSelected,
//     removeSelected,
//     emptySelected,
//     setGameDataGame,
//     setGameDataLoading,
//     resetFilter,
//     socketInit,
//     socketGame
//   }
// })
