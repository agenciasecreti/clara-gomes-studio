-- CreateTable
CREATE TABLE `pedidos_saque` (
    `id` CHAR(36) NOT NULL,
    `profissional_id` CHAR(36) NOT NULL,
    `valor` DECIMAL(10, 2) NOT NULL,
    `status` ENUM('PENDENTE', 'PAGO', 'RECUSADO', 'CANCELADO') NOT NULL DEFAULT 'PENDENTE',
    `observacao` VARCHAR(200) NULL,
    `motivo_recusa` VARCHAR(200) NULL,
    `solicitado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `decidido_em` DATETIME(3) NULL,
    `decidido_por_id` CHAR(36) NULL,
    `retirada_id` CHAR(36) NULL,

    UNIQUE INDEX `pedidos_saque_retirada_id_key`(`retirada_id`),
    INDEX `pedidos_saque_profissional_id_status_idx`(`profissional_id`, `status`),
    INDEX `pedidos_saque_status_solicitado_em_idx`(`status`, `solicitado_em`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `pedidos_saque` ADD CONSTRAINT `pedidos_saque_profissional_id_fkey` FOREIGN KEY (`profissional_id`) REFERENCES `profissionais`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pedidos_saque` ADD CONSTRAINT `pedidos_saque_decidido_por_id_fkey` FOREIGN KEY (`decidido_por_id`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pedidos_saque` ADD CONSTRAINT `pedidos_saque_retirada_id_fkey` FOREIGN KEY (`retirada_id`) REFERENCES `retiradas`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

