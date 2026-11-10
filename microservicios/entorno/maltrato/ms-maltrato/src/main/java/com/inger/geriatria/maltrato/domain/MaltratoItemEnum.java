package com.inger.geriatria.maltrato.domain;

import lombok.Getter;

@Getter
public enum MaltratoItemEnum {

    P1(1, DominioMaltrato.FISICO, "¿Le han golpeado?"),
    P2(2, DominioMaltrato.FISICO, "¿Le han dado puñetazos o patadas?"),
    P3(3, DominioMaltrato.FISICO, "¿Le han empujado o le han jalado el pelo?"),
    P4(4, DominioMaltrato.FISICO, "¿Le han aventado algún objeto?"),
    P5(5, DominioMaltrato.FISICO, "¿Le han agredido con algún cuchillo o navaja?"),

    P6(6, DominioMaltrato.PSICOLOGICO, "¿Le han humillado o se han burlado de usted?"),
    P7(7, DominioMaltrato.PSICOLOGICO, "¿Le han tratado con indiferencia o le han ignorado?"),
    P8(8, DominioMaltrato.PSICOLOGICO, "¿Le han aislado o le han corrido de la casa?"),
    P9(9, DominioMaltrato.PSICOLOGICO, "¿Le han hecho sentir miedo?"),
    P10(10, DominioMaltrato.PSICOLOGICO, "¿No han respetado sus decisiones?"),
    P11(11, DominioMaltrato.PSICOLOGICO, "¿Le han prohibido salir o que la visiten?"),

    P12(12, DominioMaltrato.NEGLIGENCIA, "¿Le han dejado de proporcionar la ropa, el calzado, etc?"),
    P13(13, DominioMaltrato.NEGLIGENCIA, "¿Le han dejado de suministrar los medicamentos que necesita?"),
    P14(14, DominioMaltrato.NEGLIGENCIA, "¿Le han negado protección cuando la necesita?"),
    P15(15, DominioMaltrato.NEGLIGENCIA, "¿Le han negado acceso a la casa que habita?"),

    P16(16, DominioMaltrato.ECONOMICO, "¿Alguien ha manejado o maneja su dinero sin su consentimiento?"),
    P17(17, DominioMaltrato.ECONOMICO, "¿Le han quitado su dinero?"),
    P18(18, DominioMaltrato.ECONOMICO, "¿Le han tomado sin permiso algún bien de su propiedad?"),
    P19(19, DominioMaltrato.ECONOMICO, "¿Le han vendido alguna propiedad de su pertenencia sin su consentimiento?"),
    P20(20, DominioMaltrato.ECONOMICO, "¿Le han presionado para que deje de ser usted el propietario de su casa o de alguna otra propiedad?"),

    P21(21, DominioMaltrato.SEXUAL, "¿Le han exigido tener relaciones sexuales aunque usted no quiera?"),
    P22(22, DominioMaltrato.SEXUAL, "¿Le han tocado sus genitales sin su consentimiento?");

    public enum DominioMaltrato {
        FISICO("Maltrato Físico"),
        PSICOLOGICO("Maltrato Psicológico"),
        NEGLIGENCIA("Negligencia"),
        ECONOMICO("Maltrato Económico / Financiero"),
        SEXUAL("Maltrato Sexual");

        private final String etiqueta;

        DominioMaltrato(String etiqueta) {
            this.etiqueta = etiqueta;
        }

        public String getEtiqueta() {
            return etiqueta;
        }
    }

    private final int numero;
    private final DominioMaltrato dominio;
    private final String enunciado;

    MaltratoItemEnum(int numero, DominioMaltrato dominio, String enunciado) {
        this.numero = numero;
        this.dominio = dominio;
        this.enunciado = enunciado;
    }

    public static MaltratoItemEnum fromNumero(int numero) {
        for (MaltratoItemEnum item : values()) {
            if (item.numero == numero) {
                return item;
            }
        }
        throw new IllegalArgumentException("Reactivo no válido para Escala de Maltrato: " + numero);
    }

    public static MaltratoItemEnum fromKey(String key) {
        if (key == null) return null;
        String normalizada = key.trim().toUpperCase();
        for (MaltratoItemEnum item : values()) {
            if (item.name().equals(normalizada) || String.valueOf(item.numero).equals(normalizada)) {
                return item;
            }
        }
        throw new IllegalArgumentException("Identificador de reactivo no válido: " + key);
    }
}

