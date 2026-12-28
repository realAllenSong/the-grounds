"""The Aviator (McConnell memorial) from the UVA Library's CC0 scan (2012, inches, upside down): cloud to a light mesh. Out: web/public/models/aviator.glb, y up, metres, origin on the ground under the pedestal."""
import os, numpy as np, open3d as o3d, trimesh
P=os.environ.get('UVA_DATA', os.path.dirname(os.path.abspath(__file__)) + '/../data') + '/'+'data/scans/aviator_20120702_clipped_PTS2PLYbin.ply'
raw=open(P,'rb').read(); i=raw.index(b'\n',raw.index(b'end_header'))+1; a=np.frombuffer(raw[i:],dtype=[('p','<f4',3),('c','u1',3)]); p=a['p'].astype(float)*.0254*[1,-1,-1]
z=np.sort(p[:,2]); floor=np.median(p[p[:,2]<z[0]+.35][:,2]); k=(p[:,2]>floor+.25)&(p[:,2]<floor+.8); H,xe,ye=np.histogram2d(p[k,0],p[k,1],bins=60); m=p[k]; j=np.unravel_index(H.argmax(),H.shape); c0=np.array([xe[j[0]],ye[j[1]]]); near=np.hypot(*(m[:,:2]-c0).T)<1.4; c=(m[near][:,:2].min(0)+m[near][:,:2].max(0))/2
q=p-[*c,floor]; r=np.hypot(q[:,0],q[:,1]); q=q[(q[:,2]>.03)&(r<np.where(q[:,2]<1.9,1.05,1.9))]; print('floor',round(floor,2),'centre',c.round(2),'height',q[:,2].max().round(2),len(q))
g=o3d.geometry.PointCloud(o3d.utility.Vector3dVector(q)).voxel_down_sample(.009); g,_=g.remove_statistical_outlier(20,2.5); g.estimate_normals(o3d.geometry.KDTreeSearchParamHybrid(.035,30)); g.orient_normals_consistent_tangent_plane(24)
M,d=o3d.geometry.TriangleMesh.create_from_point_cloud_poisson(g,depth=9,n_threads=1); d=np.asarray(d); M.remove_vertices_by_mask(d<np.quantile(d,.03)); T,n,_=M.cluster_connected_triangles(); T=np.asarray(T); n=np.asarray(n); M.remove_triangles_by_mask(n[T]<n.max()*.02); M.remove_unreferenced_vertices()
M=M.simplify_quadric_decimation(60000); M.compute_vertex_normals(); v=np.asarray(M.vertices); t=trimesh.Trimesh(np.c_[v[:,0],v[:,2],-v[:,1]],np.asarray(M.triangles),process=False); 
if t.volume<0: t.invert()
t.visual=trimesh.visual.ColorVisuals(t); t.export('web/public/models/aviator.glb'); print('triangles',len(t.faces),'box',t.bounds.round(2).tolist())
