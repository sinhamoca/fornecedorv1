const net = require('net');
const chalk = require('chalk');

class PortFinder {
  static async findAvailablePort(startPort = 3000, maxAttempts = 100) {
    for (let port = startPort; port < startPort + maxAttempts; port++) {
      if (await this.isPortAvailable(port)) {
        return port;
      }
    }
    throw new Error(`Nenhuma porta disponível encontrada entre ${startPort} e ${startPort + maxAttempts}`);
  }

  static isPortAvailable(port) {
    return new Promise((resolve) => {
      const server = net.createServer();
      
      server.listen(port, () => {
        server.once('close', () => {
          resolve(true);
        });
        server.close();
      });
      
      server.on('error', () => {
        resolve(false);
      });
    });
  }

  static logPortInfo(port) {
    console.log('\n' + '='.repeat(60));
    console.log(chalk.cyan.bold('🚀 SISTEMA COMPRASFÁCIL INICIADO COM SUCESSO!'));
    console.log('='.repeat(60));
    console.log(chalk.green(`📍 Servidor rodando na porta: ${chalk.yellow.bold(port)}`));
    console.log(chalk.green(`🌐 Acesse: ${chalk.blue.underline(`http://localhost:${port}`)}`));
    console.log(chalk.green(`📊 Dashboard: ${chalk.blue.underline(`http://localhost:${port}/dashboard`)}`));
    console.log(chalk.green(`🛠️  API Base: ${chalk.blue.underline(`http://localhost:${port}/api`)}`));
    console.log('='.repeat(60));
    console.log(chalk.magenta('💡 Comandos úteis do PM2:'));
    console.log(chalk.gray('   npm run pm2:logs    - Ver logs'));
    console.log(chalk.gray('   npm run pm2:monit   - Monitorar'));
    console.log(chalk.gray('   npm run pm2:restart - Reiniciar'));
    console.log('='.repeat(60) + '\n');
  }
}

module.exports = PortFinder;
