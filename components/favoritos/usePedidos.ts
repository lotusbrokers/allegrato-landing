import { useRef } from 'react';

/**
 * Pedidos ao servidor dos favoritos, um de cada vez: sem a fila, dois toques
 * seguidos poderiam chegar lá na ordem trocada. Sem rede, devolve null.
 */
export function usePedidos() {
  const ultimo = useRef<Promise<unknown>>(Promise.resolve());

  return (metodo: 'GET' | 'POST' | 'PUT' | 'DELETE', rota: string, corpo?: object): Promise<Response | null> => {
    const pedido = ultimo.current.then(() =>
      fetch(rota, {
        method: metodo,
        headers: corpo && { 'Content-Type': 'application/json' },
        body: corpo && JSON.stringify(corpo),
        keepalive: true, // termina mesmo que a pessoa saia da página
      }).catch(() => null),
    );
    ultimo.current = pedido;
    return pedido;
  };
}
