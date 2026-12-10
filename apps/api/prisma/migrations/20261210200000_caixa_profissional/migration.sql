-- CreateTable
CREATE TABLE `saques` (
    `id` CHAR(36) NOT NULL,
    `profissional_id` CHAR(36) NOT NULL,
    `valor` DECIMAL(10, 2) NOT NULL,
    `status` ENUM('SOLICITADO', 'PAGO', 'RECUSADO', 'CANCELADO') NOT NULL DEFAULT 'SOLICITADO',
    `forma` ENUM('PIX', 'DINHEIRO') NULL,
    `observacao` VARCHAR(200) NULL,
    `solicitado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `decidido_em` DATETIME(3) NULL,
    `decidido_por_id` CHAR(36) NULL,

    INDEX `saques_profissional_id_status_idx`(`profissional_id`, `status`),
    INDEX `saques_status_solicitado_em_idx`(`status`, `solicitado_em`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `saques` ADD CONSTRAINT `saques_profissional_id_fkey` FOREIGN KEY (`profissional_id`) REFERENCES `profissionais`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `saques` ADD CONSTRAINT `saques_decidido_por_id_fkey` FOREIGN KEY (`decidido_por_id`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

