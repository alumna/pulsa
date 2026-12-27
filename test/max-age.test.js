import http from 'http';
import { serve } from '../src/index';

const request = async ( options, path = '/index.html', headers = {} ) => {
	const server = http.createServer( serve( { dir: './test/public_html', ...options } ) );
	await new Promise( resolve => server.listen( 0, '127.0.0.1', resolve ) );
	try {
		return await new Promise( ( resolve, reject ) => {
			http.get( { host: '127.0.0.1', port: server.address().port, path, headers }, res => {
				res.resume();
				res.on( 'end', () => resolve( res.headers[ 'cache-control' ] ) );
			} ).on( 'error', reject );
		} );
	} finally {
		server.close();
	}
};

test( 'maxAge belongs to each server, even for cached files', async () => {
	expect( await request( { maxAge: 3600 } ) ).toBe( 'max-age=3600' );
	expect( await request( { maxAge: 0 } ) ).toBe( 'max-age=0' );
	expect( await request( {} ) ).toBeUndefined();
} );

test( 'only successful ranges get maxAge', async () => {
	const options = { maxAge: 60 };
	expect( await request( options, '/index.html', { range: 'bytes=1-3' } ) ).toBe( 'max-age=60' );
	expect( await request( options, '/index.html', { range: 'bytes=100-200' } ) ).toBeUndefined();
	expect( await request( options, '/missing' ) ).toBeUndefined();
} );

test( 'maxAge must be a non-negative integer in seconds', () => {
	for ( const maxAge of [ -1, 1.5, '60', Infinity ] )
		expect( () => serve( { maxAge } ) ).toThrow( /maxAge/ );
} );
