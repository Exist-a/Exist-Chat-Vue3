<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { userFriend, userLogin, userRegister } from '@/api/user.js'
import { ElNotification } from 'element-plus'
import { useDialogStore, useUserStore } from '@/stores/index.js'
import { jwtDecode } from 'jwt-decode'
import { unreadMsg } from '@/api/chat.js'

const dialogStore = useDialogStore()
const userStore = useUserStore()
const router = useRouter()

//提交数据
const loginUsername = ref('')
const loginPassword = ref('')
const registerUsername = ref('')
const registerPassword = ref('')
const passwordAgain = ref('')
//保留用户密码
const isRemember = ref('off')
const checkbox = ref('')

const rememberFn = () => {
  // 根据当前状态切换 isRemember 的值
  isRemember.value = isRemember.value === 'off' ? 'on' : 'off'
  // 打印当前状态
  // console.log(isRemember.value === 'on' ? 'on' : 'off')

  // 确保 checkbox 元素存在
  if (checkbox.value) {
    // 根据 isRemember 的值设置背景颜色
    checkbox.value.style.backgroundColor =
      isRemember.value === 'on' ? 'rgba(255, 255, 255, 0.8)' : 'rgba(255, 255, 255, 0)'
  }
}
//提示
const loginUsernameAlert = ref('')

const loginPasswordAlert = ref('')
const registerUsernameAlert = ref('')
const registerPasswordAlert = ref('')
const passwordAgainAlert = ref('')
let showUsernameAlert = false
let showPasswordAlert = false
let showPasswordAgainAlert = false
//校验数据
const checkRegisterData = () => {
  //看长度是否符合5-15位
  let flag = true
  if (registerUsername.value.length < 5 || registerUsername.value.length > 15) {
    showUsernameAlert = true
    registerUsernameAlert.value = '用户名长度应为5-15位'
    flag = false
  } else {
    showUsernameAlert = false
    registerUsernameAlert.value = ''
  }
  //看长度是否符合8-15位
  let flag1
  let flag2
  if (passwordAgain.value.length < 8 || passwordAgain.value.length > 15) {
    passwordAgainAlert.value = '密码长度应为8-15位'
    showPasswordAgainAlert = true
    flag1 = false
  } else {
    passwordAgainAlert.value = ''
    showPasswordAgainAlert = false
    flag1 = true
  }
  if (registerPassword.value.length < 8 || registerPassword.value.length > 15) {
    registerPasswordAlert.value = '密码长度应为8-15位'
    showPasswordAlert = true
    flag2 = false
  } else {
    registerPasswordAlert.value = ''
    showPasswordAlert = false
    flag2 = true
  }
  //看两次是否相同
  if (!flag1 || !flag2) {
    return false
  }
  if (passwordAgain.value !== registerPassword.value) {
    showPasswordAgainAlert = true
    passwordAgainAlert.value = '两次输入密码不符'
    return false
  } else {
    showPasswordAgainAlert = false
    passwordAgainAlert.value = ''
    // return true
  }
  return flag
}
const checkLoginData = () => {
  let flag = true
  if (loginUsername.value.length < 5 || loginUsername.value.length > 15) {
    showUsernameAlert = true
    loginUsernameAlert.value = '用户名长度应为5-15位'
    // return false
    flag = false
  } else {
    showUsernameAlert = false
    loginUsernameAlert.value = ''
    // flag = true
  }
  if (loginPassword.value.length < 8 || loginPassword.value.length > 15) {
    loginPasswordAlert.value = '密码长度应为8-15位'
    showPasswordAlert = true
    flag = false
  } else {
    loginPasswordAlert.value = ''
    showPasswordAlert = false
  }
  // return true
  return flag
}
//后端校验
const checkRegisterDataEx = async () => {
  try {
    const res = await userRegister({
      username: registerUsername.value,
      password: registerPassword.value,
      passwordAgain: passwordAgain.value,
    })
    console.log(res)
    console.log('注册成功')
    ElNotification({
      title: '注册成功',
      message: '请进行登录',
      type: 'success',
      position: 'top-right', // 通知显示的位置
    })
    return true
  } catch (err) {
    console.log(err)
    // ElMessage.error(err.response?.data?.message || '注册失败，请稍后再试')
    return false
  }
}
const checkLoginDataEx = async () => {
  try {
    const res = await userLogin({
      username: loginUsername.value,
      password: loginPassword.value,
    })
    console.log(res)
    //存储token
    localStorage.setItem('token', res.data.token)
    const decoded = jwtDecode(res.data.token)
    const tokenExpireTime = decoded.exp * 1000
    localStorage.setItem('token-expire-time', tokenExpireTime)
    userStore.token = res.data.token
    const date = new Date(res.data.bir)

    // 提取年月日（自动处理时区转换）
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0') // 月份从0开始
    const day = String(date.getDate()).padStart(2, '0')

    const formattedDate = `${year}-${month}-${day}`
    userStore.setBir(formattedDate)

    userStore.setUserPhoto(`http://localhost:80/public/image/${res.data.user_pic}`)
    userStore.setUserName(res.data.nickname)
    userStore.EID = res.data.EID

    await router.push({ path: '/login' })
    ElNotification({
      title: '登录成功',
      // message: '请进行登录',
      type: 'success',
      position: 'top-right', // 通知显示的位置
    })
    //进行数据请求
    // const info = await userInfo({ username })

    return true
  } catch (err) {
    console.log(err)
    //token过期
    if (err.status === 401) {
      localStorage.removeItem('token')
      userStore.token = ''
    }
    // ElMessage.error(err.response?.data?.message || '登录失败，请稍后再试1')

    return false
  }
}
const startRegister = async () => {
  //前端校验成功,后端检验
  if (checkRegisterData()) {
    const isReg = await checkRegisterDataEx()
    if (isReg) {
      // 注册成功，跳转到登录页
      // 这里需要根据你的路由配置进行跳转
      goLogin()
      // console.log('注册成功，跳转到登录页');
    } else {
      //注册失败
    }
  }
}
const startLogin = async () => {
  if (checkLoginData()) {
    //后端校验
    console.log('格式正确')
    const isLog = await checkLoginDataEx()
    if (isLog) {
      //跳转
      await router.push('/chatPage/chat')
    } else {
      //登录失败
    }
  }
}

//监视内容
const checkRegisterUsernameInput = (e) => {
  const filterUsername = e.target.value.replace(/[^a-zA-Z0-9]/g, '')
  if (filterUsername !== e.target.value) {
    registerUsername.value = filterUsername
    registerUsernameAlert.value = '用户名只能包含大小写字母和数字'
    showUsernameAlert = true
    return false
  } else {
    registerUsernameAlert.value = ''
    showUsernameAlert = false
    return true
  }
}
const checkRegisterPasswordInput = (e) => {
  const filterPassword = e.target.value.replace(/[^a-zA-Z0-9@]/g, '')
  if (filterPassword !== e.target.value) {
    registerPassword.value = filterPassword
    registerPasswordAlert.value = '密码只能包含大小写字母,数字和@'
    showPasswordAlert = true
    return false
  } else {
    registerPasswordAlert.value = ''
    showPasswordAlert = false
    return true
  }
}
const checkLoginUsernameInput = (e) => {
  const filterUsername = e.target.value.replace(/[^a-zA-Z0-9]/g, '')
  if (filterUsername !== e.target.value) {
    loginUsername.value = filterUsername
    loginUsernameAlert.value = '用户名只能包含大小写字母和数字'
    showUsernameAlert = true
    return false
  } else {
    loginUsernameAlert.value = ''
    showUsernameAlert = false
    return true
  }
}
const checkLoginPasswordInput = (e) => {
  const filterPassword = e.target.value.replace(/[^a-zA-Z0-9@]/g, '')
  if (filterPassword !== e.target.value) {
    loginPassword.value = filterPassword
    loginPasswordAlert.value = '密码只能包含大小写字母,数字和@'
    showPasswordAlert = true
    return false
  } else {
    loginPasswordAlert.value = ''
    showPasswordAlert = false
    return true
  }
}
const checkPasswordAgainInput = (e) => {
  const filterPassword = e.target.value.replace(/[^a-zA-Z0-9@]/g, '')
  if (filterPassword !== e.target.value) {
    passwordAgain.value = filterPassword
    passwordAgainAlert.value = '密码只能包含大小写字母,数字和@'
    showPasswordAgainAlert = true
    return false
  } else {
    // if (password !== passwordAgain) {
    //   passwordAgainAlert.value = '两次输入密码不符'
    // }
    passwordAgainAlert.value = ''
    showPasswordAgainAlert = false
    return true
  }
}

//切换模式

const Mask = ref(null)
const Login = ref(null)
const Register = ref(null)
const goRegister = () => {
  Register.value.$el.style.opacity = '1'
  Login.value.$el.style.opacity = '0'
  Mask.value.style.left = '50%'
}
const goLogin = () => {
  Register.value.$el.style.opacity = '0'
  Login.value.$el.style.opacity = '1'
  Mask.value.style.left = '0%'
}
</script>

<template>
  <div class="login-page">
    <div class="login">
      <div class="mask" ref="Mask">
        <span id="exist">Exist chat</span>
        <p id="introduce">一个由个人开发的<span>没什么用的</span>在线聊天网站</p>
      </div>
      <el-row>
        <!-- 注册 -->
        <el-col ref="Register" class="register-part" :span="12">
          <form action="">
            <p class="title">注册</p>
            <input
              @input="checkRegisterUsernameInput"
              type="text"
              class="username"
              name="username"
              v-model="registerUsername"
              minlength="5"
              maxlength="15"
              required
              placeholder="请输入用户名"
            />
            <p
              class="username-alart"
              v-show="(showUsernameAlert === true) & (registerUsernameAlert !== '')"
            >
              {{ registerUsernameAlert }}
            </p>

            <input
              @input="checkRegisterPasswordInput"
              type="text"
              class="password"
              name="password"
              v-model="registerPassword"
              required
              placeholder="请输入密码"
              minlength="8"
              maxlength="15"
            /><br />
            <p
              class="password-alert"
              v-show="(showPasswordAlert === true) & (registerPasswordAlert !== '')"
            >
              {{ registerPasswordAlert }}
            </p>
            <input
              @input="checkPasswordAgainInput"
              type="text"
              class="password"
              name="password-again"
              required
              placeholder="请再次输入密码"
              minlength="8"
              maxlength="15"
              v-model="passwordAgain"
            /><br />
            <p
              class="password-again-alert"
              v-show="(showPasswordAgainAlert === true) & (passwordAgainAlert !== '')"
            >
              {{ passwordAgainAlert }}
            </p>

            <div class="remember-box">
              <!-- <div>
                <input
                  @click="rememberFn"
                  ref="checkbox"
                  type="radio"
                  class="remember"
                  name="remember"
                  v-model="isRemember"
                />
                <label for="remember" class="remember-font">记住我</label>
              </div> -->
              <p class="goLogin" @click="goLogin">已有账号?点我登录</p>
            </div>
            <div class="register-btn" @click="startRegister">创建账户</div>
          </form>
        </el-col>
        <!-- 登录 -->
        <el-col ref="Login" :span="12" class="login-part">
          <form action="">
            <p class="title">登录</p>
            <input
              @input="checkLoginUsernameInput"
              type="text"
              class="username"
              name="username"
              v-model="loginUsername"
              minlength="5"
              maxlength="15"
              required
              placeholder="请输入用户名"
            /><br />
            <p
              class="username-alart"
              v-show="(showUsernameAlert === true) & (loginUsernameAlert !== '')"
            >
              {{ loginUsernameAlert }}
            </p>
            <br />
            <input
              @input="checkLoginPasswordInput"
              type="text"
              class="password"
              name="password"
              v-model="loginPassword"
              required
              placeholder="请输入密码"
              minlength="8"
              maxlength="15"
            /><br />
            <p
              class="password-alert"
              v-show="(showPasswordAlert === true) & (loginPasswordAlert !== '')"
            >
              {{ loginPasswordAlert }}
            </p>

            <div class="remember-box">
              <div>
                <input
                  id="remember"
                  @click="rememberFn"
                  ref="checkbox"
                  type="radio"
                  class="remember"
                  name="remember"
                  v-model="isRemember"
                />
                <label for="remember" class="remember-font">记住我</label>
              </div>
              <p class="goRegister" @click="goRegister">立即注册</p>
            </div>
            <div class="login-btn" @click="startLogin">开始体验</div>
          </form>
        </el-col>
      </el-row>
    </div>
    <div class="star"></div>
    <div class="medium-star"></div>
    <div class="big-star"></div>
  </div>
</template>

<style lang="scss" scoped>
//星空
$sky-size: 2000;
@use 'sass:string';
@use 'sass:math';

// 我们定义一个 scss 函数，用于生成指定数量的星星
@function generate-star($num) {
  $value: '#{math.random($sky-size)}px #{math.random($sky-size)}px #fff'; // 通过 random 函数随机

  // 通过循环逻辑，生成指定数量的星星
  @for $i from 2 through $num {
    $value: '#{$value}, #{math.random($sky-size)}px #{math.random($sky-size)}px #fff'; // 每次
  }
  // 去除返回值中的引号
  @return string.unquote($string: $value);
}

.star,
.medium-star,
.big-star {
  position: absolute; // 设置为绝对定位以便控制位置

  background-color: transparent;
  top: 100%; // 初始位置在屏幕下方
  left: 0;
  width: 100%;
  height: 100%;
}

.star {
  width: 1px;
  height: 1px;
  background-color: transparent;
  box-shadow: generate-star(700); // 生成700个星星
  animation: animate 80s linear infinite;
}

.medium-star {
  width: 2px;
  height: 2px;
  background-color: transparent;
  box-shadow: generate-star(400); // 生成400个星星
  animation: animate 110s linear infinite;
}

.big-star {
  width: 2.5px;
  height: 2.5px;
  background-color: transparent;
  box-shadow: generate-star(100); // 生成100个星星
  animation: animate 150s linear infinite;
}

@keyframes animate {
  from {
    transform: translateY(0);
  }
  to {
    transform: translateY(string.unquote('-#{$sky-size}px'));
  }
}

@font-face {
  font-family: '阿里妈妈灵动体 VF Thin';
  src:
    url('//at.alicdn.com/wf/webfont/EwnzDRj9F8DW/jmk2yUn07vbQ.woff2') format('woff2'),
    url('//at.alicdn.com/wf/webfont/EwnzDRj9F8DW/m6i9FANg8qG4.woff') format('woff');
  font-display: swap;
  font-weight: 100;
}

@font-face {
  font-family: '仓耳渔阳体 W02';
  font-weight: 400;
  src:
    url('//at.alicdn.com/wf/webfont/EwnzDRj9F8DW/sDVAJNpRm8xO.woff2') format('woff2'),
    url('//at.alicdn.com/wf/webfont/EwnzDRj9F8DW/wCVCXmiLVE7r.woff') format('woff');
  font-display: swap;
}

//平移动画
@keyframes Move {
  from {
    transform: translateX(0);
  }
  to {
    transform: translateX(200px);
  }
}

.login-page {
  user-select: none;
  min-height: 100vh;
  background-color: #010e1f;
  position: relative;

  .login {
    position: absolute;
    color: white;
    height: 70%;
    width: 70%;
    // margin: auto;
    left: 15%;
    top: 15%;
    box-shadow: 5px 5px 25px rgba(161, 161, 161, 0.324);
    background-color: #ffffff27;
    backdrop-filter: blur(3px) brightness(130%);
    border-radius: 10px;
    z-index: 997;

    .mask {
      // display: none;
      // animation: Move 1s ease-in-out;
      transition: left 1.25s ease;
      left: 0;
      position: absolute;
      background-color: #000000a5;
      backdrop-filter: blur(3000px) brightness(130%);
      height: 100%;
      width: 50%;
      border-radius: 10px;
      z-index: 998;
      font-family: '阿里妈妈灵动体 VF Thin', sans-serif;
      font-size: 80px;

      #introduce {
        font-family: '仓耳渔阳体 W02';
        z-index: 999;
        font-size: 16px;
        text-align: center;
        letter-spacing: 2px;

        span {
          text-decoration: line-through;
          font-size: 12px;
        }
      }

      #exist {
        display: block;
        // position: absolute;
        width: 100%;
        height: 30%;
        text-align: center;
        margin-top: 25%;
        padding: 0 10%;
        justify-items: center;
        z-index: 999;
        // top: 30%;
      }
    }

    .register-part {
      opacity: 0;
      transition: opacity 0.75s linear;
      user-select: none;
      min-height: 85vh;

      input {
        border: black solid 1.5px;
        background-color: #ffffff00;
        height: 5.5vh;
        border-radius: 10px;
        color: #ffffffb1;
        font-size: 16px;
        text-align: center;
        margin-top: 2vh;
      }

      .title {
        margin-top: 22%;
        font-family: '仓耳渔阳体 W02';
        text-align: center;
        font-size: 50px;
      }

      .username {
        margin-left: 15%;
        width: 70%;
        background-image: url(../../icon/wode.png);
        background-position: 5px center;
        background-size: 30px;
        background-repeat: no-repeat;
      }

      .password {
        margin-left: 15%;
        width: 70%;
        background-image: url(../../icon/quanxianguanli.png);
        background-position: 5px center;
        background-size: 30px;
        background-repeat: no-repeat;
      }

      .username-alart {
        background-image: url(../../icon/tips.png);
        background-size: 13px;
        background-repeat: no-repeat;
        background-position: 0 center;
        margin-left: 15%;
        font-weight: 500;
        font-size: 14px;
        color: rgb(190, 51, 51);
        padding: 0 15px;
        justify-content: center;
      }

      .password-alert {
        background-image: url(../../icon/tips.png);
        background-size: 13px;
        background-repeat: no-repeat;
        background-position: 0 center;
        margin-left: 15%;
        font-weight: 500;
        font-size: 14px;
        color: rgb(190, 51, 51);
        padding: 0 15px;
        justify-content: center;
      }

      .password-again-alert {
        background-image: url(../../icon/tips.png);
        background-size: 13px;
        background-repeat: no-repeat;
        background-position: 0 center;
        margin-left: 15%;
        font-weight: 500;
        font-size: 14px;
        color: rgb(190, 51, 51);
        padding: 0 15px;
        justify-content: center;
      }

      .remember-box {
        align-items: center;
        display: flex;
        margin-left: 15%;
        margin-right: 15%;

        margin-top: 2%;
        justify-content: space-between;

        div {
          align-items: center;

          .remember {
            height: 12px;
            width: 12px;
            margin: 2px 2px 0 0;
            cursor: pointer;
          }

          .remember-font {
            font-size: 14px;
            color: #dadadaad;
            cursor: pointer;
          }
        }
      }

      .goLogin {
        text-align: right;
        font-size: 13px;
        cursor: pointer;
      }

      .register-btn {
        height: 6vh;
        width: 70%;
        font-size: 20px;
        font-family: '仓耳渔阳体 W02';
        text-align: center;
        margin: 3vh auto;
        line-height: 6vh;
        background-color: #0000005c;
        border-radius: 10px;
        cursor: pointer;
        color: #eeeeee;
      }
    }

    .login-part {
      height: 50%;
      transition: opacity 0.75s linear;
      opacity: 1;

      input {
        border: black solid 1.5px;
        background-color: #ffffff00;
        height: 6.5vh;
        border-radius: 10px;
        color: #ffffffb1;
        font-size: 16px;
        text-align: center;
        margin-top: 2vh;
      }

      // input:focus {
      //   /* 保持聚焦时的背景色和正常状态一致 */
      //   background-color: rgba(0, 0, 0, 0);
      // }
      .title {
        margin-top: 22%;
        font-family: '仓耳渔阳体 W02';
        text-align: center;
        font-size: 50px;
      }

      .username {
        margin-left: 15%;
        width: 70%;
        background-image: url(../../icon/wode.png);
        background-position: 5px center;
        background-size: 30px;
        background-repeat: no-repeat;
      }

      .password {
        margin-left: 15%;
        width: 70%;
        background-image: url(../../icon/quanxianguanli.png);
        background-position: 5px center;
        background-size: 30px;
        background-repeat: no-repeat;
      }

      .username-alart {
        background-image: url(../../icon/tips.png);
        background-size: 13px;
        background-repeat: no-repeat;
        background-position: 0 center;
        margin-left: 15%;
        font-weight: 500;
        font-size: 14px;
        color: rgb(190, 51, 51);
        padding: 0 15px;
        justify-content: center;
      }

      .password-alert {
        background-image: url(../../icon/tips.png);
        background-size: 13px;
        background-repeat: no-repeat;
        background-position: 0 center;
        margin-left: 15%;
        font-weight: 500;
        font-size: 14px;
        color: rgb(190, 51, 51);
        padding: 0 15px;
        justify-content: center;
      }

      .remember-box {
        align-items: center;
        display: flex;
        margin-left: 15%;
        margin-right: 15%;

        margin-top: 2%;
        justify-content: space-between;

        div {
          align-items: center;

          .remember {
            height: 12px;
            width: 12px;
            margin: 2px 2px 0 0;
            cursor: pointer;
          }

          .remember-font {
            font-size: 14px;
            color: #dadadaad;
            cursor: pointer;
          }
        }

        .goRegister {
          text-align: right;
          font-size: 13px;
          cursor: pointer;
        }
      }

      .login-btn {
        height: 6vh;
        width: 70%;
        font-size: 20px;
        font-family: '仓耳渔阳体 W02', serif;
        //margin-top: 15%;
        text-align: center;
        margin: 3vh auto;
        line-height: 6vh;
        background-color: #0000005c;
        border-radius: 10px;
        cursor: pointer;
        color: #eeeeee;
      }
    }
  }
}
</style>
