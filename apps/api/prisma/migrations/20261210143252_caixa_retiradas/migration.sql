-- CreateTable
CREATE TABLE `retiradas` (
    `id` CHAR(36) NOT NULL,
    `profissional_id` CHAR(36) NOT NULL,
    `valor` DECIMAL(10, 2) NOT NULL,
    `observacao` VARCHAR(200) NULL,
    `registrada_por` CHAR(36) NULL,
    `registrada_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `retiradas_profissional_id_registrada_em_idx`(`profissional_id`, `registrada_em`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `retiradas` ADD CONSTRAINT `retiradas_profissional_id_fkey` FOREIGN KEY (`profissional_id`) REFERENCES `profissionais`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `retiradas` ADD CONSTRAINT `retiradas_registrada_por_fkey` FOREIGN KEY (`registrada_por`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
