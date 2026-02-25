import axios from 'axios'
import { useUserStore } from '@/stores/index.js'
import { ElMessage } from 'element-plus'
import router from '@/router'

const UserStore = useUserStore()

const baseURL = 'http://localhost:80'
const instance = axios.create({
  baseURL,
  timeout: 10000,
  headers: {
    // 'Content-Type': 'application/json',
    'Content-Type': 'application/json; charset=utf-8',
  },
})

// 请求拦截器
instance.interceptors.request.use(
  (config) => {
    // if (UserStore.token) {
    //   config.headers.Authorization = UserStore.token
    // }
    return config
  },
  (error) => Promise.reject(error),
)

// 响应拦截器
instance.interceptors.response.use(
  (response) => {
    // 处理业务成功
    if (response.status === 200) {
      console.log(200)
      return response.data // 返回整个响应体，包含message和status
    }

    // 处理业务错误
    ElMessage.error(response.data.message || '未知错误')
    return Promise.reject(response.data)
  },
  (error) => {
    console.log('error')
    // 处理网络错误
    if (error.response) {
      // 服务器返回了非200状态码
      const { status, data } = error.response

      // 处理401未授权
      if (status === 401) {
        UserStore.clearToken()
        router.push('/login')
      }

      // 处理其他错误
      const errorMessage = data.message || `服务异常 (${status})`
      ElMessage.error(errorMessage)
      return Promise.reject({ status, message: errorMessage })
    } else if (error.request) {
      // 请求已发送，但没有收到响应
      ElMessage.error('请求超时或服务器无响应')
      return Promise.reject({ status: 504, message: '请求超时或服务器无响应' })
    } else {
      // 其他错误（如请求配置错误）
      ElMessage.error('请求配置错误: ' + error.message)
      return Promise.reject({ status: 400, message: '请求配置错误: ' + error.message })
    }
  },
)

export default instance
