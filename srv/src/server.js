import http from 'node:http';
import handleRequest from './app.js';
import { config } from './config/index.js';
import { ensureSeedUsers } from './security/user.service.js';

const server = http.createServer(handleRequest);

async function bootstrap() {
  try {
    const result = await ensureSeedUsers();
    if (result.seeded) {
      console.log(`  用户定义表已初始化演示账号：${result.seeded} 个`);
    }
  } catch (error) {
    console.warn(`  [警告] 用户定义表不可用：${error.message}`);
    console.warn('  请先根据数据结构 Excel 建表：node dataMng/cli.js <Excel路径> 用户定义');
  }

  server.listen(config.PORT, () => {
    console.log('');
    console.log('  企业低代码平台演示服务已启动');
    console.log(`  访问地址: http://localhost:${config.PORT}`);
    console.log('  演示账号:');
    console.log('    admin / admin123   系统管理员（全部权限）');
    console.log('    buyer / buyer123   采购专员（采购申请读写 + 采购订单只读）');
    console.log('    sales / sales123   销售专员（销售订单读写，仅本人数据）');
    console.log('');
  });
}

bootstrap();

process.on('SIGINT', () => {
  server.close(() => process.exit(0));
});
