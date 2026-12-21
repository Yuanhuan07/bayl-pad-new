import { createApp } from 'vue'
import {
  ConfigProvider, NavBar, Tabs, Tab, Cell, CellGroup, Icon, Button, Tag, Search,
  Checkbox, CheckboxGroup, Collapse, CollapseItem, Popup, Field, DropdownMenu,
  DropdownItem, Divider, Empty, NoticeBar, Radio, RadioGroup, Switch, Progress,
  Badge, Image as VanImage, Grid, GridItem, Stepper, ActionSheet, Loading, Space, Popover
} from 'vant'
import 'vant/lib/index.css'
import './styles.css'
import App from './App.vue'

const app = createApp(App)

;[
  ConfigProvider, NavBar, Tabs, Tab, Cell, CellGroup, Icon, Button, Tag, Search,
  Checkbox, CheckboxGroup, Collapse, CollapseItem, Popup, Field, DropdownMenu,
  DropdownItem, Divider, Empty, NoticeBar, Radio, RadioGroup, Switch, Progress,
  Badge, VanImage, Grid, GridItem, Stepper, ActionSheet, Loading, Space, Popover
].forEach(component => app.use(component))

app.mount('#app')
