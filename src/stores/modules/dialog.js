import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useDialogStore = defineStore(
  'dialog-information',
  () => {
    const dialogs = ref([])
    const friends = ref([
      // {
      //   img: '/src/assets/moon.jpg',
      //   name: '小E',
      //   id: 0,
      //   newDialog: 'hello',
      //   newDiaStamp: 1743129839000,
      //   EID: '1000002',
      //   bri: '2006-07-13',
      //   noReadMsg: 1,
      // },
      // {
      //   img: '/src/assets/test.jpg',
      //   name: 'Test1',
      //   id: 1,
      //   newDialog: 'nihao',
      //   newDiaStamp: 1743129839000,
      //   EID: '1000003',
      //   bri: '2005-11-05',
      //   noReadMsg: 0,
      // },
      // {
      //   img: '/src/assets/test2.jpg',
      //   name: 'Test2',
      //   id: 2,
      //   newDialog: '你谁？',
      //   newDiaStamp: 1743129839000,
      //   EID: '1000004',
      //   bri: '2005-11-05',
      //   noReadMsg: 1,
      // },
    ])
    const increaseUnreadMsg = (receiver_id) => {
      const friend = friends.value.find((item) => item.EID === receiver_id)
      if (friend) {
        friend.noReadMsg += 1
      }
    }

    return {
      friends,
      dialogs,
      increaseUnreadMsg,
    }
  },
  {
    persist: true,
  },
)
