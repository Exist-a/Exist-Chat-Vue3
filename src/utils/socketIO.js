
import { io } from 'socket.io-client'
import { useDialogStore, usePageStore, useUserStore } from '@/stores'
import { getFile, insertOfflineMsg } from '@/api/chat.js'

const userStore = useUserStore()
const dialogStore = useDialogStore()
const pageStore = usePageStore()

//文件名缩写
const handleFileName = (name) => {
  if (typeof name !== 'string') return ''

  const lastDotIndex = name.lastIndexOf('.')
  const extension = lastDotIndex >= 0 ? name.slice(lastDotIndex) : ''
  const mainPart = lastDotIndex >= 0 ? name.slice(0, lastDotIndex) : name

  if (mainPart.length <= 9) {
    return name // 长度不超过9（7+2），直接返回原字符串
  } else {
    const firstPart = mainPart.slice(0, 6)
    const lastPart = mainPart.slice(-2)
    return firstPart + '...' + lastPart + extension
  }
}

async function getFileExtensionIcon(extension) {
  try {
    const iconPath = `/src/icon/icon_files/${extension}.png`
    // 尝试加载对应的图标
    return await convertProjectImageToDataURL(iconPath)
  } catch (error) {
    console.warn(`未找到 ${extension} 对应的图标，使用默认图标`)
    // 如果找不到特定后缀的图标，返回默认图标
    return await convertProjectImageToDataURL('/src/icon/file-black.png')
  }
}

// 图片转DataURL函数
async function convertProjectImageToDataURL(path) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous' // 处理跨域（如果需要）

    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height

      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0)

      // 转换为DataURL
      resolve(canvas.toDataURL('image/png'))
    }

    img.onerror = (error) => {
      reject(new Error(`Failed to load image: ${path}`))
    }

    img.src = path
  })
}

export default {
  socket: null, // 存储WebSocket实例

  // 连接服务器
  connect(EID) {
    EID = String(EID)
    this.socket = io('ws://localhost:80', {
      query: { EID }, // 告诉服务器当前用户ID
    })

    // 监听新消息推送（由服务端触发）
    this.socket.on('new-message', async (message) => {
      console.log('message', message)
      const index = dialogStore.friends.findIndex(
        (item) => String(item.EID) === String(message.sender_id),
      )
      console.log(index)
      if (message.content === '') {
        //说明为file或img，请求数据
        const res = await getFile(message.file_id, message.type)
        console.log(res)
        if (message.type === 'file') {
          let size_type, size
          if (Number(res.data[0].size) >= 1048576) {
            size = (Number(res.data[0].size) / 1024 / 1024).toFixed(1)
            size_type = 'M'
          } else {
            size = (Number(res.data[0].size) / 1024).toFixed(1)

            size_type = 'K'
          }

          message.file = {
            file_name: handleFileName(decodeURIComponent(res.data[0].name)),
            size,
            size_type,
          }
          message.serverUrl = res.data[0].path
          const lastDotIndex = res.data[0].name.lastIndexOf('.')
          const extension = res.data[0].name.slice(lastDotIndex + 1).toUpperCase()
          message.fileImgUrl = await getFileExtensionIcon(extension)
          dialogStore.friends[index].newDialog = '[文件]'
        } else {
          let size_type, size
          if (Number(res.data[0].size) >= 1048576) {
            size = (Number(res.data[0].size) / 1024 / 1024).toFixed(1)
            size_type = 'M'
          } else {
            size = (Number(res.data[0].size) / 1024).toFixed(1)

            size_type = 'K'
          }
          message.img = {
            file_name: res.data[0].name,
            size,
            size_type,
            file_type: 'image',
          }
          message.serverUrl = res.data[0].path
          const encodedFileName = encodeURIComponent(res.data[0].name)
          const baseUrl = 'http://localhost:80'
          const response = await fetch(`${baseUrl}/public/image/${encodedFileName}`)
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`)
          }

          const blob = await response.blob()
          // 创建可用于img src的URL
          message.imgSrc = URL.createObjectURL(blob)
          dialogStore.friends[index].newDialog = '[图片]'
        }
      } else {
        dialogStore.friends[index].newDialog = message.content
      }
      message.who = 0
      message.word = message.content
      dialogStore.dialogs[index].push(message)
    })
    //
    this.socket.on('unread-num', (receiver_id) => {
      dialogStore.increaseUnreadMsg(receiver_id)
    })

    // 连接断开时自动重连（简化逻辑）
    this.socket.on('disconnect', () => {
      setTimeout(() => this.connect(EID), 3000)
    })

    this.socket.on('user-offline', async (msg) => {
      await insertOfflineMsg(msg.sender_id, msg.receiver_id, msg.msg_id, msg.create_time)
    })
  },
  //发送文件
  sendFile(receiver_id, word, type, id, file_id) {
    if (!this.socket) {
      console.error('WebSocket未连接')
      return
    }
    const message = {
      file_id,
      word,
      type,
      id,
      sender_id: userStore.EID,
      receiver_id,
      create_time: new Date().toISOString(),
    }
    // 通过Socket.IO发送消息到服务端
    this.socket.emit('send-message', message)
  },
  // 发送消息
  sendMessage(receiver_id, word, type, id) {
    if (!this.socket) {
      console.error('WebSocket未连接')
      return
    }

    const message = {
      word,
      type,
      id,
      sender_id: userStore.EID,
      receiver_id,
      create_time: new Date().toISOString(),
    }
    console.log(message)
    // 通过Socket.IO发送消息到服务端
    this.socket.emit('send-message', message)
  },
  // 切换用户
  enterConversation() {
    if (!this.socket) {
      console.error('WebSocket未连接')
      return
    }
    if (dialogStore.friends.length !== 0) {
      this.socket.emit('enter-message', {
        sender_id: userStore.EID,
        receiver_id: dialogStore.friends[pageStore.getCurFriend()].EID,
      })
    }
  },
  // 断开连接
  disconnect() {
    this.socket?.disconnect()
  },
}
