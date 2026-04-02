import { PragmaticServer } from '@cashflow/api';
import { auth } from '@cashflow/core';
import type { Wallet } from '@cashflow/core/db/tables';
import { getCorsHeaders } from '../server.config';

export async function handlePragmatic(
	req: Request,
	pathname: string
): Promise<Response | null> {
	const origin = req.headers.get('origin');
	const openMatch = pathname.match(
		/^\/pragmatic\/([^/]+)\/gs2c\/openGame\.do$/
	);
	if (openMatch && req.method === 'GET') {
		const game = openMatch[1];
		const url = new URL(req.url);
		const symbol = url.searchParams.get('gameSymbol') || 'vs20olympgate';
		const mgckey = url.searchParams.get('mgckey') || '';

		const pragmaticUrl = `https://demogamesfree.pragmaticplay.net/gs2c/openGame.do?gameSymbol=${symbol}&platform=WEB&language=en&casinoId=default&mgckey=${encodeURIComponent(mgckey)}`;

		try {
			const resp = await fetch(pragmaticUrl);
			let html = await resp.text();
			const protocol = req.headers.get('x-forwarded-proto') || 'http';
			const host = req.headers.get('host') || 'localhost:3000';
			const ourGameService = `${protocol}://${host}/pragmatic/${game}/gs2c/ge/v3/gameService`;
			html = html.replace(
				/"gameService":"[^"]*"/g,
				`"gameService":"${ourGameService}"`
			);
			return new Response(html, {
				headers: {
					'Content-Type': 'text/html; charset=utf-8',
					...getCorsHeaders(origin),
				},
			});
		} catch (e) {
			return new Response('Error loading game: ' + e, {
				status: 500,
				headers: getCorsHeaders(origin),
			});
		}
	}

	const gsMatch = pathname.match(
		/^\/pragmatic\/([^/]+)\/gs2c\/ge\/v3\/gameService$/
	);
	if (gsMatch && req.method === 'POST') {
		const game = gsMatch[1];
		const formData = await req.formData();
		const mgckey = (formData.get('mgckey') as string) || '';

		const tokenMatch = mgckey.match(/SESSION@(.+)$/);
		const token = tokenMatch ? tokenMatch[1] : '';

		let session = await auth.api.getSession({ headers: req.headers });
		if (!session && token) {
			session = await auth.api.getSession({
				headers: new Headers({ cookie: `auth_token=${token}` }),
			});
		}

		const userId = session?.user?.id ? Number(session.user.id) : 1;
		const userBalance = session?.user?.activeWallet
			? (Number((session.user.activeWallet as Wallet).creditBalance) ||
					100000) / 100
			: 1000;

		const gameIdMap: Record<string, number> = {
			GatesOfOlympus: 1,
			SweetBonanza: 2,
		};
		const gameId = (game && gameIdMap[game]) || 1;

		const protocol = req.headers.get('x-forwarded-proto') || 'http';
		const host = req.headers.get('host') || 'localhost:3000';
		const callbackUrl = `${protocol}://${host}/pragmatic/${game}/gs2c/ge/v3/gameService`;

		const pragmaticServer = new PragmaticServer();
		const response = pragmaticServer.get({
			userId,
			balance: userBalance,
			shop_id: 1,
			game_id: gameId,
			callbackUrl,
			action: (formData.get('action') as string) || '',
			c: Number(formData.get('c')) || 20,
			l: Number(formData.get('l')) || 1,
			index: Number(formData.get('index')) || 0,
			counter: Number(formData.get('counter')) || 0,
			pur: (formData.get('pur') as string) || '',
			bl: Number(formData.get('bl')) || 0,
			settings: (formData.get('settings') as string) || '',
		});

		return new Response(response || '', {
			headers: { 'Content-Type': 'text/plain', ...getCorsHeaders(origin) },
		});
	}

	return null;
}
