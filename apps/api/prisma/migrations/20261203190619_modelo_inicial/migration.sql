-- CreateTable
CREATE TABLE `clientes` (
    `id` CHAR(36) NOT NULL,
    `nome` VARCHAR(120) NOT NULL,
    `whatsapp` VARCHAR(20) NOT NULL,
    `consentimento_whatsapp` BOOLEAN NOT NULL DEFAULT false,
    `data_cadastro` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `clientes_whatsapp_key`(`whatsapp`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `profissionais` (
    `id` CHAR(36) NOT NULL,
    `nome` VARCHAR(120) NOT NULL,
    `funcao` VARCHAR(60) NOT NULL,
    `ordem` INTEGER NOT NULL DEFAULT 0,
    `ativo` BOOLEAN NOT NULL DEFAULT true,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `servicos` (
    `id` CHAR(36) NOT NULL,
    `nome` VARCHAR(120) NOT NULL,
    `categoria` VARCHAR(60) NOT NULL,
    `valor` DECIMAL(10, 2) NOT NULL,
    `duracao_minutos` INTEGER NOT NULL,
    `ativo` BOOLEAN NOT NULL DEFAULT true,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `profissional_servicos` (
    `profissional_id` CHAR(36) NOT NULL,
    `servico_id` CHAR(36) NOT NULL,

    INDEX `profissional_servicos_servico_id_idx`(`servico_id`),
    PRIMARY KEY (`profissional_id`, `servico_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `usuarios` (
    `id` CHAR(36) NOT NULL,
    `nome` VARCHAR(120) NOT NULL,
    `email` VARCHAR(160) NOT NULL,
    `senha_hash` VARCHAR(100) NOT NULL,
    `papel` ENUM('ADMIN', 'PROFISSIONAL') NOT NULL,
    `profissional_id` CHAR(36) NULL,
    `ativo` BOOLEAN NOT NULL DEFAULT true,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `usuarios_email_key`(`email`),
    UNIQUE INDEX `usuarios_profissional_id_key`(`profissional_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `horarios_trabalho` (
    `id` CHAR(36) NOT NULL,
    `profissional_id` CHAR(36) NOT NULL,
    `dia_semana` INTEGER NOT NULL,
    `hora_inicio` CHAR(5) NOT NULL,
    `hora_fim` CHAR(5) NOT NULL,
    `intervalo_inicio` CHAR(5) NULL,
    `intervalo_fim` CHAR(5) NULL,

    UNIQUE INDEX `horarios_trabalho_profissional_id_dia_semana_key`(`profissional_id`, `dia_semana`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bloqueios` (
    `id` CHAR(36) NOT NULL,
    `profissional_id` CHAR(36) NULL,
    `inicio` DATETIME(3) NOT NULL,
    `fim` DATETIME(3) NOT NULL,
    `motivo` VARCHAR(120) NOT NULL,

    INDEX `bloqueios_inicio_fim_idx`(`inicio`, `fim`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `feriados` (
    `data` CHAR(10) NOT NULL,
    `descricao` VARCHAR(120) NOT NULL,

    PRIMARY KEY (`data`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `agendamentos` (
    `id` CHAR(36) NOT NULL,
    `cliente_id` CHAR(36) NOT NULL,
    `profissional_id` CHAR(36) NOT NULL,
    `servico_id` CHAR(36) NOT NULL,
    `inicio` DATETIME(3) NOT NULL,
    `fim` DATETIME(3) NOT NULL,
    `valor_final` DECIMAL(10, 2) NOT NULL,
    `percentual_comissao` DECIMAL(5, 2) NOT NULL,
    `comissao_prof` DECIMAL(10, 2) NOT NULL,
    `status` ENUM('PENDENTE', 'CONFIRMADO', 'CONCLUIDO', 'CANCELADO', 'NAO_COMPARECEU') NOT NULL DEFAULT 'PENDENTE',
    `concluido_em` DATETIME(3) NULL,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `atualizado_em` DATETIME(3) NOT NULL,

    INDEX `agendamentos_profissional_id_inicio_idx`(`profissional_id`, `inicio`),
    INDEX `agendamentos_inicio_idx`(`inicio`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notificacoes` (
    `id` CHAR(36) NOT NULL,
    `agendamento_id` CHAR(36) NOT NULL,
    `tipo` ENUM('CONFIRMACAO', 'LEMBRETE_24H') NOT NULL,
    `status` ENUM('PENDENTE', 'ENVIADA', 'FALHOU', 'CANCELADA') NOT NULL DEFAULT 'PENDENTE',
    `mensagem` TEXT NOT NULL,
    `tentativas` INTEGER NOT NULL DEFAULT 0,
    `agendar_para` DATETIME(3) NOT NULL,
    `enviada_em` DATETIME(3) NULL,
    `erro` VARCHAR(500) NULL,
    `id_mensagem_provedor` VARCHAR(120) NULL,

    INDEX `notificacoes_status_agendar_para_idx`(`status`, `agendar_para`),
    UNIQUE INDEX `notificacoes_agendamento_id_tipo_key`(`agendamento_id`, `tipo`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `profissional_servicos` ADD CONSTRAINT `profissional_servicos_profissional_id_fkey` FOREIGN KEY (`profissional_id`) REFERENCES `profissionais`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `profissional_servicos` ADD CONSTRAINT `profissional_servicos_servico_id_fkey` FOREIGN KEY (`servico_id`) REFERENCES `servicos`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `usuarios` ADD CONSTRAINT `usuarios_profissional_id_fkey` FOREIGN KEY (`profissional_id`) REFERENCES `profissionais`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `horarios_trabalho` ADD CONSTRAINT `horarios_trabalho_profissional_id_fkey` FOREIGN KEY (`profissional_id`) REFERENCES `profissionais`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bloqueios` ADD CONSTRAINT `bloqueios_profissional_id_fkey` FOREIGN KEY (`profissional_id`) REFERENCES `profissionais`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `agendamentos` ADD CONSTRAINT `agendamentos_cliente_id_fkey` FOREIGN KEY (`cliente_id`) REFERENCES `clientes`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `agendamentos` ADD CONSTRAINT `agendamentos_profissional_id_fkey` FOREIGN KEY (`profissional_id`) REFERENCES `profissionais`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `agendamentos` ADD CONSTRAINT `agendamentos_servico_id_fkey` FOREIGN KEY (`servico_id`) REFERENCES `servicos`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notificacoes` ADD CONSTRAINT `notificacoes_agendamento_id_fkey` FOREIGN KEY (`agendamento_id`) REFERENCES `agendamentos`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
