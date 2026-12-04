# Fisher & Paykel

Supervise sus electrodomésticos Fisher & Paykel desde Gladys, a través de la nube de Fisher & Paykel.

## Configuración

Abra la pestaña **Configuración**, introduzca la dirección de la API en la nube, el correo y la contraseña de su cuenta Fisher & Paykel y guarde. El intervalo de actualización (mínimo 60 s) define la frecuencia de lectura de la nube. El estado de la conexión se muestra en pantalla. El acceso es **solo en la nube** y funciona en todos los países.

## Uso

Cada aparato de la cuenta se convierte en un dispositivo de Gladys con su estado (en marcha o no), la puerta, el tiempo restante (minutos) y el ciclo actual. Los aparatos son de solo lectura.

## Escenas y paneles

**Disparadores**: _Ciclo terminado_ (variables `name`, `cycle`) y _Aparato sin conexión_ (variable `name`), filtrables por aparato. **Acción**: _Actualizar los aparatos_ lee la nube ahora y devuelve el número de aparatos. **Widget**: _Aparatos_ lista cada aparato (en marcha con tiempo restante, en reposo o sin conexión) con un botón de actualización.

## Limitación conocida

Fisher & Paykel no publica su API en la nube. La integración espera los endpoints descritos en `src/client.js`; deben verificarse con el servicio real.
