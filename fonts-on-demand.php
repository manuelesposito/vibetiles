<?php
/**
 * FONTS ON DEMAND (2026-09-23, docs/fonts-on-demand.md).
 *
 * wordpress.org takes a plugin only as a zip under 10 MB, and the font
 * library's files were 7.6 MB of 9.1. So the zip carries only the fonts the
 * built-in styles wear (fonts.json), and a library face's files are fetched
 * the first time the owner picks it: server to server, once, from the
 * addresses tools/font-library.py wrote to font-files.json, into
 * uploads/live-design-panel/fonts/, where one stylesheet holds the @font-face
 * rules of every face fetched so far.
 *
 * Readers only ever get files from the site itself. Nothing on a public page
 * loads from a font service: loading Google Fonts from Google's servers passes
 * the visitor's address to Google, and a Munich court fined a site for it in
 * 2022. A face not fetched yet is simply a stack whose first name the browser
 * does not have, so it falls back to its section's system face.
 *
 * @package Vibetiles
 */

defined( 'ABSPATH' ) || exit;

function architrave_fonts_dir() {
	$up = wp_upload_dir( null, false );
	return array(
		'path' => trailingslashit( $up['basedir'] ) . 'live-design-panel/fonts/',
		'url'  => set_url_scheme( trailingslashit( $up['baseurl'] ) . 'live-design-panel/fonts/' ),
	);
}

function architrave_fonts_fs() {
	global $wp_filesystem;
	require_once ABSPATH . 'wp-admin/includes/file.php';
	if ( ! $wp_filesystem instanceof WP_Filesystem_Base ) {
		if ( ! WP_Filesystem( false, architrave_fonts_dir()['path'] ) ) {
			return null;
		}
	}
	return $wp_filesystem;
}

function architrave_fonts_manifest() {
	static $faces = null;
	if ( null === $faces ) {
		$file  = plugin_dir_path( ARCHITRAVE_PANEL_FILE ) . 'font-files.json';
		$data  = file_exists( $file ) ? json_decode( (string) file_get_contents( $file ), true ) : null; // phpcs:ignore WordPressVIPMinimum.Performance.FetchingRemoteData.FileGetContentsUnknown
		$faces = is_array( $data ) && ! empty( $data['faces'] ) ? $data['faces'] : array();
	}
	return $faces;
}

function architrave_fonts_have( $served = false ) {
	$dir = architrave_fonts_dir()['path'];
	$css = null;
	if ( $served ) {
		$css = @file_get_contents( $dir . 'fonts.css' ); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged, WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- the local sheet can be removed by a concurrent prune.
		if ( false === $css ) {
			return array();
		}
	}
	$have = array();
	foreach ( architrave_fonts_manifest() as $id => $face ) {
		if ( empty( $face['files'] ) || ! is_file( $dir . $face['licence']['name'] ) ) {
			continue;
		}
		foreach ( $face['files'] as $f ) {
			if ( ! is_file( $dir . $f['name'] ) || ( $served && false === strpos( $css, 'src: url("' . $f['name'] . '")' ) ) ) {
				continue 2;
			}
		}
		$have[] = $id;
	}
	return $have;
}

function architrave_fonts_write_error() {
	return new WP_Error( 'architrave_font_folder', __( 'The uploads folder cannot be written to.', 'vibetiles' ), array( 'status' => 500 ) );
}

function architrave_fonts_locked( $mutate ) {
	$dir = architrave_fonts_dir()['path'];
	if ( ! wp_mkdir_p( $dir ) ) {
		clearstatcache( true, $dir );
		if ( ! is_dir( $dir ) ) {
			return architrave_fonts_write_error();
		}
	}
	if ( ! wp_is_writable( $dir ) ) {
		return architrave_fonts_write_error();
	}
	$fs = architrave_fonts_fs();
	if ( ! $fs ) {
		return architrave_fonts_write_error();
	}
	$lock = @fopen( $dir . 'fonts.css.lock', 'c' ); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged, WordPress.WP.AlternativeFunctions.file_system_operations_fopen -- flock requires a local file handle.
	if ( false === $lock ) {
		return architrave_fonts_write_error();
	}
	try {
		if ( ! @flock( $lock, LOCK_EX ) ) { // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged -- some network filesystems do not support advisory locks.

			clearstatcache( true );
			return $mutate( $dir, $fs );
		}
		clearstatcache( true );
		return $mutate( $dir, $fs );
	} finally {
		fclose( $lock ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_fclose -- closing the handle also releases the lock.
	}
}

function architrave_fonts_replace( $fs, $file, $body ) {
	$tmp = $file . '.part';
	if ( is_link( $tmp ) ) {
		return false;
	}

	if ( $fs->put_contents( $tmp, $body, FS_CHMOD_FILE ) && @rename( $tmp, $file ) ) { // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged, WordPress.WP.AlternativeFunctions.rename_rename -- same-directory rename gives atomic replacement.
		clearstatcache( true, $file );
		return true;
	}
	wp_delete_file( $tmp );
	return false;
}

function architrave_fonts_delete( $file ) {
	clearstatcache( true, $file );
	if ( is_file( $file ) || is_link( $file ) || is_dir( $file ) ) {
		wp_delete_file( $file );
		clearstatcache( true, $file );
	}
	return ! is_file( $file ) && ! is_link( $file ) && ! is_dir( $file );
}

function architrave_fonts_write_css( $fs, $dir, $have ) {
	$file  = $dir . 'fonts.css';
	$faces = architrave_fonts_manifest();
	if ( ! $have ) {
		return architrave_fonts_delete( $file );
	}
	$rules = array( '/* Vibetiles: the library faces fetched for this site. Written by the plugin; each face\'s licence is beside its files. */' );
	foreach ( $have as $id ) {
		foreach ( $faces[ $id ]['files'] as $f ) {
			$rules[] = sprintf(
				'@font-face { font-family: "%s"; font-style: %s; font-weight: %s; font-display: swap; src: url("%s") format("woff2"); unicode-range: %s; }',
				$faces[ $id ]['family'],
				$f['style'],
				$f['weight'],
				$f['name'],
				$f['range']
			);
		}
	}
	return architrave_fonts_replace( $fs, $file, implode( "\n", $rules ) . "\n" );
}

function architrave_fonts_get( $url, $limit ) {
	if ( 0 !== strpos( $url, 'https://cdn.jsdelivr.net/' ) ) { // phpcs:ignore PluginCheck.CodeAnalysis.Offloading.OffloadedContent -- nothing is served from jsDelivr: this is the allow-list guard for a one-time, admin-initiated, server-side fetch into the site's own uploads (readme.txt, External services). Visitors' pages load fonts only from this site.
		return new WP_Error( 'architrave_font_source', __( 'Not a font address.', 'vibetiles' ), array( 'status' => 502 ) );
	}
	$download = wp_tempnam( 'vibetiles-font' );
	if ( ! $download ) {
		return architrave_fonts_write_error();
	}
	try {
		$res = wp_safe_remote_get(
			$url,
			array(
				'timeout'             => 30,
				'redirection'         => 0,
				'headers'             => array( 'Accept-Encoding' => 'identity' ),
				'limit_response_size' => $limit + 1,
				'stream'              => true,
				'filename'            => $download,
			)
		);
		if ( is_wp_error( $res ) ) {
			$res->add_data( array( 'status' => 502 ) );
			return $res;
		}
		if ( 200 !== (int) wp_remote_retrieve_response_code( $res ) ) {
			return new WP_Error( 'architrave_font_fetch', __( 'The font server did not return the requested file.', 'vibetiles' ), array( 'status' => 502 ) );
		}
		$body = file_get_contents( $download, false, null, 0, $limit + 1 ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- bounded read of the local HTTP temp file.
		if ( false === $body ) {
			return architrave_fonts_write_error();
		}
		if ( '' === $body || strlen( $body ) > $limit ) {
			return new WP_Error( 'architrave_font_size', __( 'The font download was empty or too large.', 'vibetiles' ), array( 'status' => 502 ) );
		}
		return $body;
	} finally {
		wp_delete_file( $download );
	}
}

function architrave_fonts_fetch( $face, $dir, $fs ) {

	$jobs    = array_merge( array( $face['licence'] ), $face['files'] );
	$created = array();
	$saved   = false;
	try {
		foreach ( $jobs as $i => $job ) {
			$woff2 = $i > 0;
			$name  = $job['name'];
			if ( ! preg_match( '/\A[a-z0-9][a-z0-9.-]*\.' . ( $woff2 ? 'woff2' : 'txt' ) . '\z/i', $name ) ) {
				return new WP_Error( 'architrave_font_name', __( 'The font library names an invalid file.', 'vibetiles' ), array( 'status' => 500 ) );
			}
			$file = $dir . $name;
			if ( is_file( $file ) && filesize( $file ) > 0 ) {
				continue;
			}
			$body = architrave_fonts_get( $job['url'], $woff2 ? 1024 * 1024 : 64 * 1024 );
			if ( is_wp_error( $body ) ) {
				return $body;
			}
			if ( $woff2 ) {
				$header = strlen( $body ) >= 48 ? unpack( 'Nlength', substr( $body, 8, 4 ) ) : array();
				if ( 'wOF2' !== substr( $body, 0, 4 ) || ( $header['length'] ?? 0 ) !== strlen( $body ) ) {
					return new WP_Error( 'architrave_font_file', __( 'The font server returned an invalid WOFF2 file.', 'vibetiles' ), array( 'status' => 502 ) );
				}
			} elseif ( false !== strpos( $body, "\0" ) ) {
				return new WP_Error( 'architrave_font_licence', __( 'The font server returned an invalid licence file.', 'vibetiles' ), array( 'status' => 502 ) );
			}
			if ( ! architrave_fonts_replace( $fs, $file, $body ) ) {
				return architrave_fonts_write_error();
			}
			$created[] = $file;
		}
		$saved = architrave_fonts_write_css( $fs, $dir, architrave_fonts_have() );
		return $saved ? true : architrave_fonts_write_error();
	} finally {
		if ( ! $saved ) {
			foreach ( $created as $file ) {
				architrave_fonts_delete( $file );
			}
		}
	}
}

function architrave_fonts_published() {
	$used = array();
	if ( ! function_exists( 'architrave_site_styles' ) ) {
		return $used;
	}
	$records = architrave_site_styles()['styles'];

	if ( function_exists( 'architrave_preview_links' ) ) {
		foreach ( architrave_preview_links() as $link ) {
			if ( is_array( $link['record'] ) ) {
				$records[] = $link['record'];
			}
		}
	}
	foreach ( $records as $record ) {
		$names = array( $record['face'] ?? '', $record['sans'] ?? '' );
		foreach ( (array) ( $record['roles'] ?? array() ) as $role ) {
			$names[] = is_array( $role ) ? ( $role['font'] ?? ( $role['face'] ?? '' ) ) : '';
		}
		foreach ( $names as $n ) {
			if ( is_string( $n ) && '' !== $n ) {
				$used[ $n ] = true;
			}
		}
	}
	return array_values( array_intersect( array_keys( $used ), array_keys( architrave_fonts_manifest() ) ) );
}

function architrave_fonts_prune( $keep, $dir, $fs ) {
	$faces = architrave_fonts_manifest();
	$stay  = array_unique( array_merge( architrave_fonts_published(), $keep ) );
	$have  = architrave_fonts_have();

	if ( ! architrave_fonts_write_css( $fs, $dir, array_intersect( $have, $stay ) ) ) {
		return architrave_fonts_write_error();
	}
	$failed = false;
	foreach ( $faces as $id => $face ) {
		if ( in_array( $id, $stay, true ) ) {
			continue;
		}
		$deleted = true;
		foreach ( $face['files'] as $file ) {
			if ( ! architrave_fonts_delete( $dir . $file['name'] ) ) {
				$deleted = false;
			}
		}

		if ( ! $deleted || ! architrave_fonts_delete( $dir . $face['licence']['name'] ) ) {
			$failed = true;
		}
	}
	return $failed ? architrave_fonts_write_error() : array_values( array_diff( $have, $stay ) );
}

function architrave_fonts_route() {
	register_rest_route(
		'architrave/v1',
		'/fonts',
		array(
			'methods'             => WP_REST_Server::CREATABLE,
			'permission_callback' => static function () {
				return current_user_can( 'edit_theme_options' );
			},
			'args'                => array(
				'id'    => array(
					'type'    => 'string',
					'pattern' => '^[a-z0-9-]{1,64}$',
				),
				'prune' => array( 'type' => 'boolean' ),
				'keep'  => array(
					'type'  => 'array',
					'items' => array(
						'type'    => 'string',
						'pattern' => '^[a-z0-9-]{1,64}$',
					),
				),
			),
			'callback'            => static function ( $request ) {
				$id    = $request->get_param( 'id' );
				$prune = (bool) $request->get_param( 'prune' );
				if ( ! $prune && ! is_string( $id ) ) {
					return new WP_Error( 'architrave_no_action', __( 'Nothing to do.', 'vibetiles' ), array( 'status' => 400 ) );
				}
				if ( ! $prune && ! isset( architrave_fonts_manifest()[ $id ] ) ) {
					return new WP_Error( 'architrave_no_font', __( 'No such font.', 'vibetiles' ), array( 'status' => 404 ) );
				}
				return architrave_fonts_locked(
					static function ( $dir, $fs ) use ( $request, $id, $prune ) {
						$gone = array();
						if ( $prune ) {
							$gone = architrave_fonts_prune( (array) $request->get_param( 'keep' ), $dir, $fs );
							if ( is_wp_error( $gone ) ) {
								return $gone;
							}
						} elseif ( ! in_array( $id, architrave_fonts_have( true ), true ) ) {
							$done = architrave_fonts_fetch( architrave_fonts_manifest()[ $id ], $dir, $fs );
							if ( is_wp_error( $done ) ) {
								return $done;
							}
						}
						return rest_ensure_response(
							array(
								'have'    => architrave_fonts_have( true ),
								'removed' => $gone,
								'css'     => architrave_fonts_css_url(),
							)
						);
					}
				);
			},
		)
	);
}
add_action( 'rest_api_init', 'architrave_fonts_route' );

function architrave_fonts_css_url() {
	$d    = architrave_fonts_dir();
	$file = $d['path'] . 'fonts.css';
	$hash = is_file( $file ) ? @hash_file( 'sha256', $file ) : false; // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged -- a concurrent first install or prune can remove it.
	return is_string( $hash ) ? add_query_arg( 'ver', substr( $hash, 0, 16 ), $d['url'] . 'fonts.css' ) : '';
}

function architrave_fonts_enqueue() {
	if ( ! architrave_panel_runs() ) {
		return;
	}
	$css = architrave_fonts_css_url();
	if ( '' !== $css ) {
		wp_enqueue_style( 'architrave-font-files', $css, array(), null ); // phpcs:ignore WordPress.WP.EnqueuedResourceParameters.MissingVersion -- the address carries its own
	}
	if ( ! current_user_can( 'edit_theme_options' ) ) {
		return;
	}
	$rel = 'assets/js/font-fetch.js';
	wp_enqueue_script( 'architrave-font-fetch', plugin_dir_url( ARCHITRAVE_PANEL_FILE ) . $rel, array( 'architrave-font-library' ), architrave_panel_asset_version( $rel ), array( 'in_footer' => true ) );
	wp_add_inline_script(
		'architrave-font-fetch',
		'window.architraveFonts = ' . wp_json_encode(
			array(
				'url'   => rest_url( 'architrave/v1/fonts' ),
				'nonce' => wp_create_nonce( 'wp_rest' ),
				'have'  => architrave_fonts_have( true ),
			)
		) . ';',
		'before'
	);
}
add_action( 'wp_enqueue_scripts', 'architrave_fonts_enqueue', 12 );
